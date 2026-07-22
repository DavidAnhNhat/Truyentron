import { Chapter, Novel, NovelMeta } from '../types'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

// Host free tier có thể mất ~50s để "thức dậy" sau khi ngủ, nên timeout phải đủ dài
const REQUEST_TIMEOUT_MS = 90_000

/** Giữ lại mã HTTP để nơi gọi phân biệt được "dữ liệu không còn" (404 — phải
 *  đồng bộ lại) với lỗi mạng nhất thời (chỉ cần báo và thử lại). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers ?? {})
  if (options.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    })
    if (!response.ok) {
      // FastAPI trả lỗi dạng {"detail": "..."} — bóc ra để hiện ĐÚNG lý do
      // (vd "Website chưa được hỗ trợ") thay vì một câu chung chung.
      let detail = ''
      try {
        const data = await response.json()
        if (data && typeof data.detail === 'string') detail = data.detail
      } catch {
        // thân phản hồi không phải JSON — bỏ qua, dùng thông báo mặc định
      }
      throw new ApiError(detail || `Máy chủ báo lỗi (HTTP ${response.status}).`, response.status)
    }
    return response.json()
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Máy chủ phản hồi quá lâu. Vui lòng thử lại.', 408)
    }
    // fetch ném TypeError khi KHÔNG tới được server (backend chưa chạy / sai địa
    // chỉ). Đây là lỗi hay bị nhầm thành "link sai" — nói thẳng ra cho dễ sửa.
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra backend đã chạy chưa.', 0)
  } finally {
    clearTimeout(timer)
  }
}

export async function pingHealth() {
  return request<{ status: string }>('/health')
}

export async function importNovel(url: string): Promise<NovelMeta> {
  return request<NovelMeta>('/import/', {
    method: 'POST',
    body: JSON.stringify({ url }),
  })
}

// Lưu ý: đường dẫn phải khớp CHÍNH XÁC dấu "/" cuối với route backend,
// nếu lệch sẽ bị 307 redirect trên mỗi request (chậm gấp đôi, dễ lỗi sau proxy HTTPS).
export async function fetchNovels(search?: string): Promise<Novel[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return request<Novel[]>(`/novels/${query}`)
}

export async function deleteNovel(novelId: number) {
  return request(`/novels/${novelId}`, { method: 'DELETE' })
}

export async function fetchNovelChapters(novelId: number): Promise<Chapter[]> {
  return request<Chapter[]>(`/novels/${novelId}/chapters`)
}

export async function fetchChapter(novelId: number, chapterId: number): Promise<Chapter> {
  return request<Chapter>(`/novels/${novelId}/chapters/${chapterId}`)
}

export async function saveProgress(novelId: number, chapterId: number, position: number) {
  return request('/progress', {
    method: 'POST',
    body: JSON.stringify({ novel_id: novelId, chapter_id: chapterId, position }),
  })
}

export interface ReadingProgress {
  novel_id: number
  chapter_id: number | null
  position: number
  updated_at: string
}

/** Backend trả 404 khi truyện chưa từng được đọc — đó là trạng thái bình
 *  thường, không phải lỗi, nên quy về null thay vì ném ngoại lệ. */
export async function fetchProgress(novelId: number): Promise<ReadingProgress | null> {
  try {
    return await request<ReadingProgress>(`/progress/${novelId}`)
  } catch {
    return null
  }
}

export interface LibraryStats {
  total_novels: number
  total_chapters: number
  favorite_count: number
}

export async function fetchStats(): Promise<LibraryStats> {
  return request<LibraryStats>('/stats')
}

export async function downloadNovel(novelId: number) {
  return request(`/novels/${novelId}/download`, { method: 'POST' })
}

export async function saveNovel(metadata: NovelMeta) {
  const payload = {
    title: metadata.title,
    author: metadata.author,
    source_url: metadata.source_url,
    cover_url: metadata.cover_url,
    genres: metadata.genres,
    description: metadata.description,
    status: metadata.status,
  };
  return request<Novel>('/novels/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function testImport() {
  return request<NovelMeta>('/import/test', { method: 'POST' })
}

// ── Phiên đọc (thống kê) ───────────────────────────────────────────
// Server chỉ là bản sao lưu / cầu nối giữa các thiết bị; nguồn hiển thị chính
// vẫn là localStorage nên các hàm này luôn được gọi kiểu "cố gắng, hỏng thì thôi".

interface ServerReadingSession {
  client_id: string
  novel_id: number | null
  novel_title: string | null
  chapter_id: number | null
  chapter_number: number | null
  words: number
  active_ms: number
  started_at_ms: number
}

/** Shape gọn của một phiên đọc phía client, khai báo tại đây để api không phải
 *  phụ thuộc ngược vào lib. lib/statsStore mới là nơi định nghĩa ReadingSession
 *  đầy đủ; hai shape này cố ý trùng trường. */
export interface ApiReadingSession {
  id: string
  novelId: number | null
  novelTitle: string
  chapterId: number | null
  chapterNumber: number | null
  words: number
  activeMs: number
  startedAt: number
}

function toServer(s: ApiReadingSession): ServerReadingSession {
  return {
    client_id: s.id,
    novel_id: s.novelId,
    novel_title: s.novelTitle,
    chapter_id: s.chapterId,
    chapter_number: s.chapterNumber,
    words: s.words,
    active_ms: s.activeMs,
    started_at_ms: s.startedAt,
  }
}

function fromServer(s: ServerReadingSession): ApiReadingSession {
  return {
    id: s.client_id,
    novelId: s.novel_id,
    novelTitle: s.novel_title ?? '',
    chapterId: s.chapter_id,
    chapterNumber: s.chapter_number,
    words: s.words,
    activeMs: s.active_ms,
    startedAt: s.started_at_ms,
  }
}

export async function pushReadingSessions(sessions: ApiReadingSession[]): Promise<void> {
  if (!sessions.length) return
  await request('/reading-sessions', {
    method: 'POST',
    body: JSON.stringify({ sessions: sessions.map(toServer) }),
  })
}

export async function fetchReadingSessions(sinceMs?: number): Promise<ApiReadingSession[]> {
  const query = sinceMs != null ? `?since_ms=${sinceMs}` : ''
  const rows = await request<ServerReadingSession[]>(`/reading-sessions${query}`)
  return rows.map(fromServer)
}
