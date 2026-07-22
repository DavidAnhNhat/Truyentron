/** Kho nhật ký phiên đọc tại máy.
 *
 *  localStorage là NGUỒN CHÍNH để hiển thị: luôn tức thì, không phụ thuộc mạng,
 *  và trên host free tier còn bền hơn cả database (DB có thể bị dựng lại khi
 *  redeploy). Server chỉ là bản sao lưu và cầu nối giữa các thiết bị.
 *
 *  Mỗi phiên có `id` do trình duyệt sinh. Ghi là UPSERT theo id: một phiên được
 *  chốt điểm nhiều lần (lúc ẩn tab, lúc rời chương) nên phải ghi đè chứ không
 *  thêm mới, nếu không một chương đọc sẽ bị đếm thành nhiều lượt. */

import { fetchReadingSessions, pushReadingSessions } from '../services/api'
import type { ReadingSession } from './readingStats'

const STORAGE_KEY = 'reading-stats-v1'
/** Tập id đã đẩy lên server thành công — để chỉ gửi phần còn thiếu. */
const SYNCED_KEY = 'reading-stats-synced-v1'

export function newSessionId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// Cache trong bộ nhớ để khỏi parse localStorage mỗi lần đọc.
let cache: Map<string, ReadingSession> | null = null

function read(): Map<string, ReadingSession> {
  if (cache) return cache
  cache = new Map()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const list = JSON.parse(raw) as ReadingSession[]
      for (const s of list) if (s && s.id) cache.set(s.id, s)
    }
  } catch {
    // Hỏng dữ liệu hoặc chế độ riêng tư: coi như chưa có nhật ký.
  }
  return cache
}

function persist(map: Map<string, ReadingSession>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...map.values()]))
  } catch {
    // Hết dung lượng: mất sao lưu tại máy không sao, bỏ qua.
  }
}

function readSyncedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SYNCED_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

function writeSyncedIds(ids: Set<string>) {
  try {
    localStorage.setItem(SYNCED_KEY, JSON.stringify([...ids]))
  } catch {
    // Bỏ qua — lần sau chỉ là đẩy lại thừa vài bản ghi (server tự khử trùng).
  }
}

/** Danh sách phiên, sắp theo thời gian bắt đầu. */
export function getSessions(): ReadingSession[] {
  return [...read().values()].sort((a, b) => a.startedAt - b.startedAt)
}

/** Ghi/cập nhật một phiên và cố đẩy lên server (không chặn, hỏng thì thôi). */
export function upsertSession(session: ReadingSession): void {
  const map = read()
  map.set(session.id, session)
  persist(map)

  // Giá trị vừa đổi nên đánh dấu là chưa đồng bộ để lần đẩy sau gửi lại.
  const synced = readSyncedIds()
  if (synced.delete(session.id)) writeSyncedIds(synced)

  void pushUnsynced()
}

/** Đẩy các phiên chưa đồng bộ lên server. An toàn khi gọi lặp: server upsert
 *  theo client_id nên gửi trùng không nhân đôi. */
export async function pushUnsynced(): Promise<void> {
  const synced = readSyncedIds()
  const pending = getSessions().filter((s) => !synced.has(s.id))
  if (!pending.length) return
  try {
    await pushReadingSessions(pending)
    for (const s of pending) synced.add(s.id)
    writeSyncedIds(synced)
  } catch {
    // Ngoại tuyến hoặc server đang ngủ: giữ nguyên, lần sau thử lại.
  }
}

/** Lần đầu trên một thiết bị (nhật ký local rỗng) thì kéo về từ server. Ngược
 *  lại vẫn đẩy phần còn thiếu lên. Gọi khi mở trang thống kê. */
export async function syncWithServer(): Promise<ReadingSession[]> {
  const local = read()
  if (local.size === 0) {
    try {
      const remote = await fetchReadingSessions()
      if (remote.length) {
        const map = read()
        const synced = readSyncedIds()
        for (const s of remote) {
          map.set(s.id, s)
          synced.add(s.id) // vừa lấy từ server nên coi như đã đồng bộ
        }
        persist(map)
        writeSyncedIds(synced)
      }
    } catch {
      // Không lấy được thì thôi, trang vẫn chạy với nhật ký rỗng.
    }
  } else {
    await pushUnsynced()
  }
  return getSessions()
}
