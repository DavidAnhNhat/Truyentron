/** Tổng hợp số liệu đọc từ nhật ký phiên đọc.
 *
 *  Mọi phép chia khung (ngày/tuần/tháng) đều theo giờ ĐỊA PHƯƠNG của trình
 *  duyệt, tính từ mốc epoch tuyệt đối `startedAt`. Server cố ý không đụng tới
 *  múi giờ — nó chỉ lưu con số epoch, còn "hôm nay" là hôm nay của người đọc.
 *
 *  Các hàm ở đây đều thuần (không phụ thuộc React/DOM) để tách bạch và dễ soi. */

export interface ReadingSession {
  /** Mã do trình duyệt sinh; một phiên chốt điểm nhiều lần vẫn giữ nguyên mã. */
  id: string
  novelId: number | null
  novelTitle: string
  chapterId: number | null
  chapterNumber: number | null
  /** Số chữ (âm tiết) của chương, đếm lúc mở chương. */
  words: number
  /** Thời gian đọc thực (đã trừ lúc ẩn tab và lúc để yên không thao tác). */
  activeMs: number
  /** Mốc bắt đầu phiên, epoch mili-giây. */
  startedAt: number
}

export type StatsRange = 'day' | 'week' | 'month'

export interface Bucket {
  /** Mốc đầu khung, epoch ms — cũng là khoá gộp. */
  start: number
  /** Nhãn gọn cho trục hoành. */
  label: string
  /** Nhãn đầy đủ cho tooltip. */
  fullLabel: string
  chapters: number
  words: number
  activeMs: number
}

export interface Summary {
  chapters: number
  words: number
  activeMs: number
  /** Số truyện chạm tới trong khung. */
  novels: number
  /** Tốc độ đọc thường thấy (chữ/phút), null khi chưa đủ dữ liệu. */
  speed: number | null
  /** Ngày có đọc trong khung. */
  activeDays: number
}

export interface NovelTotal {
  novelId: number | null
  title: string
  activeMs: number
  chapters: number
}

export interface Streak {
  current: number
  best: number
}

export const RANGE_CONFIG: Record<StatsRange, { label: string; buckets: number }> = {
  day: { label: 'Ngày', buckets: 30 },
  week: { label: 'Tuần', buckets: 12 },
  month: { label: 'Tháng', buckets: 12 },
}

// ── Mốc thời gian địa phương ──────────────────────────────────────

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Đầu tuần tính từ THỨ HAI — quen thuộc hơn với người Việt so với Chủ nhật. */
function startOfWeek(d: Date): Date {
  const x = startOfDay(d)
  const mondayOffset = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - mondayOffset)
  return x
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

/** Đưa một mốc về đầu khung tương ứng với `range`. */
function bucketStart(ms: number, range: StatsRange): number {
  const d = new Date(ms)
  if (range === 'day') return startOfDay(d).getTime()
  if (range === 'week') return startOfWeek(d).getTime()
  return startOfMonth(d).getTime()
}

const MONTHS_VI = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12']

function labelFor(start: number, range: StatsRange): { label: string; fullLabel: string } {
  const d = new Date(start)
  if (range === 'day') {
    return {
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      fullLabel: `${d.getDate()} ${MONTHS_VI[d.getMonth()].toLowerCase()}, ${d.getFullYear()}`,
    }
  }
  if (range === 'week') {
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    return {
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      fullLabel: `Tuần ${d.getDate()}/${d.getMonth() + 1} – ${end.getDate()}/${end.getMonth() + 1}`,
    }
  }
  return {
    label: MONTHS_VI[d.getMonth()],
    fullLabel: `Tháng ${d.getMonth() + 1}, ${d.getFullYear()}`,
  }
}

/** Danh sách mốc đầu khung, từ cũ tới mới, gồm cả khung rỗng để trục liền mạch. */
function bucketStarts(range: StatsRange, count: number, now = new Date()): number[] {
  const starts: number[] = []
  if (range === 'day') {
    const base = startOfDay(now)
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(base)
      d.setDate(d.getDate() - i)
      starts.push(d.getTime())
    }
  } else if (range === 'week') {
    const base = startOfWeek(now)
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(base)
      d.setDate(d.getDate() - i * 7)
      starts.push(d.getTime())
    }
  } else {
    const base = startOfMonth(now)
    for (let i = count - 1; i >= 0; i--) {
      starts.push(new Date(base.getFullYear(), base.getMonth() - i, 1).getTime())
    }
  }
  return starts
}

// ── Gộp khung cho biểu đồ thời gian ───────────────────────────────

export function bucketSessions(sessions: ReadingSession[], range: StatsRange, now = new Date()): Bucket[] {
  const { buckets } = RANGE_CONFIG[range]
  const starts = bucketStarts(range, buckets, now)
  const index = new Map<number, Bucket>()
  const ordered = starts.map((start) => {
    const { label, fullLabel } = labelFor(start, range)
    const bucket: Bucket = { start, label, fullLabel, chapters: 0, words: 0, activeMs: 0 }
    index.set(start, bucket)
    return bucket
  })

  for (const s of sessions) {
    const bucket = index.get(bucketStart(s.startedAt, range))
    if (!bucket) continue // ngoài cửa sổ đang xem
    bucket.chapters += 1
    bucket.words += s.words
    bucket.activeMs += s.activeMs
  }
  return ordered
}

/** Mốc đầu cửa sổ ứng với một range (để tính tổng khớp với biểu đồ). */
export function windowStart(range: StatsRange, now = new Date()): number {
  return bucketStarts(range, RANGE_CONFIG[range].buckets, now)[0]
}

// ── Số liệu tổng ──────────────────────────────────────────────────

function median(values: number[]): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** Tốc độ đọc thường thấy, chữ/phút.
 *
 *  Lấy TRUNG VỊ của tốc độ từng phiên (không phải tổng chữ / tổng giờ): một
 *  phiên lỡ mở rồi bấm chương sau ngay sẽ cho tốc độ hàng vạn chữ/phút và kéo
 *  lệch số trung bình, còn trung vị thì phớt lờ nó. Chỉ tính các phiên đủ dài
 *  và đủ chữ để con số có nghĩa. */
export function readingSpeed(sessions: ReadingSession[]): number | null {
  const qualified = sessions.filter((s) => s.activeMs >= 30_000 && s.words >= 80)
  if (!qualified.length) return null
  const speeds = qualified.map((s) => s.words / (s.activeMs / 60000))
  return Math.round(median(speeds))
}

function localDayKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function summarize(sessions: ReadingSession[]): Summary {
  let chapters = 0
  let words = 0
  let activeMs = 0
  const novels = new Set<number | string>()
  const days = new Set<string>()

  for (const s of sessions) {
    chapters += 1
    words += s.words
    activeMs += s.activeMs
    novels.add(s.novelId ?? s.novelTitle)
    days.add(localDayKey(s.startedAt))
  }

  return {
    chapters,
    words,
    activeMs,
    novels: novels.size,
    speed: readingSpeed(sessions),
    activeDays: days.size,
  }
}

/** Phân bố thời gian đọc theo 24 giờ trong ngày (giờ địa phương). */
export function hourHistogram(sessions: ReadingSession[]): number[] {
  const hours = new Array(24).fill(0)
  for (const s of sessions) {
    hours[new Date(s.startedAt).getHours()] += s.activeMs
  }
  return hours
}

/** Xếp hạng truyện theo thời gian đọc trong tập phiên đã cho. */
export function topNovels(sessions: ReadingSession[], limit = 5): NovelTotal[] {
  const map = new Map<number | string, NovelTotal>()
  for (const s of sessions) {
    const key = s.novelId ?? s.novelTitle
    const current = map.get(key)
    if (current) {
      current.activeMs += s.activeMs
      current.chapters += 1
    } else {
      map.set(key, {
        novelId: s.novelId,
        title: s.novelTitle || 'Truyện đã xoá',
        activeMs: s.activeMs,
        chapters: 1,
      })
    }
  }
  return [...map.values()].sort((a, b) => b.activeMs - a.activeMs).slice(0, limit)
}

/** Chuỗi ngày đọc liên tiếp: hiện tại và kỷ lục. */
export function readingStreak(sessions: ReadingSession[], now = new Date()): Streak {
  if (!sessions.length) return { current: 0, best: 0 }

  const dayMs = 86_400_000
  const dayStamps = new Set<number>()
  for (const s of sessions) dayStamps.add(startOfDay(new Date(s.startedAt)).getTime())
  const sorted = [...dayStamps].sort((a, b) => a - b)

  // Kỷ lục: quãng liên tiếp dài nhất.
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] - sorted[i - 1] === dayMs ? run + 1 : 1
    if (run > best) best = run
  }

  // Hiện tại: đếm ngược từ hôm nay (hoặc hôm qua nếu hôm nay chưa đọc).
  const today = startOfDay(now).getTime()
  let cursor = dayStamps.has(today) ? today : today - dayMs
  let current = 0
  while (dayStamps.has(cursor)) {
    current += 1
    cursor -= dayMs
  }

  return { current, best }
}

// ── Định dạng ─────────────────────────────────────────────────────

/** "2 giờ 15 phút" · "45 phút" · "30 giây" — gọn để đặt trong ô số liệu. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  if (totalSeconds < 60) return `${totalSeconds} giây`
  const totalMinutes = Math.round(totalSeconds / 60)
  if (totalMinutes < 60) return `${totalMinutes} phút`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes ? `${hours} giờ ${minutes} phút` : `${hours} giờ`
}

/** Rút gọn số lớn cho nhãn trục: 12.400 → "12,4N". */
export function compactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')}Tr`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace('.', ',')}N`
  return String(Math.round(value))
}
