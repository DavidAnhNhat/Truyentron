import { useCallback, useRef, useState } from 'react'

/** Nhật ký đọc lưu tại máy.
 *
 *  Backend đã có /progress nhưng chỉ giữ được một mốc cho mỗi truyện và mỗi lần
 *  đọc lại tốn một request. Bản ghi local cho phép dựng ngay khối "Đang đọc" ở
 *  trang chủ mà không cần gọi mạng, đồng thời nhớ đủ tên chương để hiển thị.
 *  Server vẫn là nguồn đồng bộ giữa các thiết bị. */

export interface ReadingRecord {
  novelId: number
  chapterId: number
  chapterNumber: number
  chapterTitle: string
  scroll: number
  updatedAt: number
}

const STORAGE_KEY = 'reading-history-v1'

/** Ghi localStorage là thao tác đồng bộ — giới hạn tần suất khi cuộn. */
const SCROLL_WRITE_INTERVAL_MS = 1000

type HistoryMap = Record<number, ReadingRecord>

function load(): HistoryMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as HistoryMap) : {}
  } catch {
    return {}
  }
}

function persist(map: HistoryMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Hết dung lượng hoặc chế độ riêng tư: mất nhật ký không sao, bỏ qua.
  }
}

export function useReadingHistory() {
  const [history, setHistory] = useState<HistoryMap>(load)

  // Bản sao trong ref để lượt cuộn cập nhật được mà không phải re-render.
  const historyRef = useRef(history)
  const lastScrollWriteRef = useRef(0)

  const write = useCallback((map: HistoryMap) => {
    historyRef.current = map
    persist(map)
  }, [])

  const recordChapter = useCallback(
    (novelId: number, chapter: { id: number; number: number; title: string }) => {
      const current = historyRef.current[novelId]

      // Mở chương khác thì đọc từ đầu; còn quay lại đúng chương đang đọc dở thì
      // phải giữ nguyên vị trí cũ, nếu không thao tác "đọc tiếp" sẽ tự xoá mất
      // đúng cái vị trí mà nó cần khôi phục.
      const resuming = current?.chapterId === chapter.id

      const next: HistoryMap = {
        ...historyRef.current,
        [novelId]: {
          novelId,
          chapterId: chapter.id,
          chapterNumber: chapter.number,
          chapterTitle: chapter.title,
          scroll: resuming ? current.scroll : 0,
          updatedAt: Date.now(),
        },
      }
      write(next)
      setHistory(next)
    },
    [write],
  )

  /** Gọi liên tục trong lúc cuộn: cố ý KHÔNG setState để tránh re-render. */
  const recordScroll = useCallback(
    (novelId: number, scroll: number) => {
      const current = historyRef.current[novelId]
      if (!current) return

      const now = Date.now()
      if (now - lastScrollWriteRef.current < SCROLL_WRITE_INTERVAL_MS) return
      lastScrollWriteRef.current = now

      write({
        ...historyRef.current,
        [novelId]: { ...current, scroll, updatedAt: now },
      })
    },
    [write],
  )

  const forget = useCallback(
    (novelId: number) => {
      const next = { ...historyRef.current }
      delete next[novelId]
      write(next)
      setHistory(next)
    },
    [write],
  )

  const getRecord = useCallback((novelId: number) => historyRef.current[novelId], [])

  const records = Object.values(history)
  const mostRecent = records.length
    ? records.reduce((latest, item) => (item.updatedAt > latest.updatedAt ? item : latest))
    : null

  return { history, mostRecent, recordChapter, recordScroll, forget, getRecord }
}
