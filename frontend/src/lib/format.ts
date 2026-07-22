/** Chuẩn hoá dữ liệu cào về trước khi hiển thị.
 *  Nguồn scrape trộn cả menu điều hướng của website vào metadata,
 *  nên toàn bộ việc làm sạch gom về một chỗ thay vì rải trong JSX. */

/** Mục cuối của thanh menu thể loại trên các site nguồn.
 *  Mọi thứ đứng sau nó thường mới là thể loại thật của truyện. */
const NAV_SENTINEL = 'khác'

/** Số mục tối thiểu để coi chuỗi genres là "đã dính cả menu site". */
const NAV_POLLUTION_THRESHOLD = 20

export function parseGenres(raw?: string | null, limit = 4): string[] {
  if (!raw) return []

  let parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

  // Chuỗi dài bất thường = đã nuốt trọn menu site. Cắt lấy phần sau mục cuối
  // của menu; phần đuôi này bám sát thể loại thật của truyện hơn nhiều.
  if (parts.length > NAV_POLLUTION_THRESHOLD) {
    const lastNavIndex = parts.map((part) => part.toLowerCase()).lastIndexOf(NAV_SENTINEL)
    if (lastNavIndex !== -1 && lastNavIndex < parts.length - 1) {
      parts = parts.slice(lastNavIndex + 1)
    }
  }

  const seen = new Set<string>()
  const result: string[] = []
  for (const part of parts) {
    // Bỏ từ khoá SEO viết thường kiểu "truyện tiên hiệp" — trùng nghĩa, nhiễu.
    if (part.startsWith('truyện ')) continue
    const key = part.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(part)
    if (result.length >= limit) break
  }
  return result
}

export interface ParsedDescription {
  text: string
  rating?: { score: number; votes: number }
}

const RATING_PATTERN = /^\s*Đánh giá:\s*([\d.]+)\s*\/\s*10\s*từ\s*([\d.,]+)\s*lượt\s*/i

/** Nút "Xem thêm" của trang nguồn bị nuốt vào cuối phần giới thiệu. */
const READ_MORE_TAIL = /\s*Xem thêm\s*[»>]*\s*$/i

/** Bản cào mất dấu cách sau dấu chấm ("...Trần Tây Phồn.Cậu đội mũ..."),
 *  khiến câu dính liền nhau và rất khó đọc. Chỉ chèn lại dấu cách khi sau dấu
 *  câu là một chữ hoa — số thập phân như "9.0" vì thế không bị đụng tới. */
function repairSentenceSpacing(text: string): string {
  return text.replace(/([.!?]["”»]?)(\p{Lu})/gu, '$1 $2')
}

/** Mô tả cào về bị dán sẵn "Đánh giá: 9.0/10 từ 941 lượt" ở đầu, không có dấu
 *  ngăn cách. Tách ra để dùng như số liệu thật thay vì để lẫn trong văn bản. */
export function parseDescription(raw?: string | null): ParsedDescription {
  if (!raw) return { text: '' }

  const clean = (value: string) => repairSentenceSpacing(value.replace(READ_MORE_TAIL, '').trim())

  const match = raw.match(RATING_PATTERN)
  if (!match) return { text: clean(raw) }

  const score = Number.parseFloat(match[1])
  const votes = Number.parseInt(match[2].replace(/[.,]/g, ''), 10)

  return {
    text: clean(raw.slice(match[0].length)),
    rating: Number.isFinite(score) && Number.isFinite(votes) ? { score, votes } : undefined,
  }
}

export interface ParsedChapterTitle {
  /** Phần phụ đề sau số chương, rỗng nếu chương không có tên riêng. */
  subtitle: string
  /** Nhãn đầy đủ để đọc thành tiếng, luôn có "Chương N". */
  full: string
}

const CHAPTER_PREFIX = /^\s*ch[uư]ơng\s*(\d+)\s*[:.\-–—]?\s*/i

/** Tiêu đề trong DB dính liền kiểu "Chương1: Quyển 1: Năm bắt đầu ấy". */
export function parseChapterTitle(title: string, number: number): ParsedChapterTitle {
  const subtitle = title.replace(CHAPTER_PREFIX, '').trim()
  return {
    subtitle,
    full: subtitle ? `Chương ${number} · ${subtitle}` : `Chương ${number}`,
  }
}

/** Ảnh bìa từ googleusercontent trả về kích thước gốc (=w0-h0-c) rồi bị nhồi
 *  vào ô 90px. Ép đúng bề ngang cần dùng để tiết kiệm băng thông đáng kể. */
export function coverAt(url: string | undefined | null, width: number): string | undefined {
  if (!url) return undefined
  if (!/googleusercontent\.com/.test(url)) return url
  return url.replace(/=[-\w]+$/, `=w${width}`)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value)
}

/** "3 ngày trước" — ngắn hơn và dễ quét mắt hơn ngày tuyệt đối. */
export function relativeTime(iso: string | number | Date): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''

  const diffMs = Date.now() - then
  const minutes = Math.round(diffMs / 60000)
  if (minutes < 1) return 'vừa xong'
  if (minutes < 60) return `${minutes} phút trước`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`

  const days = Math.round(hours / 24)
  if (days < 30) return `${days} ngày trước`

  const months = Math.round(days / 30)
  if (months < 12) return `${months} tháng trước`

  return `${Math.round(months / 12)} năm trước`
}

/** Hai chữ cái đầu, dùng khi truyện không có ảnh bìa. */
export function initialsOf(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}
