import { useEffect, useMemo, useState } from 'react'
import { parseChapterTitle } from '../lib/format'
import type { Chapter } from '../types'

interface ChapterPanelProps {
  chapters: Chapter[]
  currentChapterId?: number
  onSelect: (chapter: Chapter) => void
}

/** Số chương mỗi khoảng — vừa đủ để quét mắt mà không phải cuộn dài. */
const RANGE_SIZE = 50

/** Trần kết quả tìm kiếm, giữ số nút trong DOM ở mức có kiểm soát. */
const SEARCH_LIMIT = 60

export function ChapterPanel({ chapters, currentChapterId, onSelect }: ChapterPanelProps) {
  const ranges = useMemo(() => {
    const result: { start: number; end: number; items: Chapter[] }[] = []
    for (let i = 0; i < chapters.length; i += RANGE_SIZE) {
      const items = chapters.slice(i, i + RANGE_SIZE)
      if (!items.length) continue
      result.push({ start: items[0].number, end: items[items.length - 1].number, items })
    }
    return result
  }, [chapters])

  const currentRangeIndex = useMemo(() => {
    if (!currentChapterId) return 0
    const found = ranges.findIndex((range) => range.items.some((item) => item.id === currentChapterId))
    return found === -1 ? 0 : found
  }, [ranges, currentChapterId])

  const [activeRange, setActiveRange] = useState(currentRangeIndex)
  const [query, setQuery] = useState('')

  // Mở panel ở đúng khoảng chứa chương đang đọc thay vì luôn về đầu truyện.
  useEffect(() => setActiveRange(currentRangeIndex), [currentRangeIndex])

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return null

    // Gõ toàn số = nhảy thẳng tới chương đó.
    if (/^\d+$/.test(trimmed)) {
      const target = Number.parseInt(trimmed, 10)
      return chapters.filter((chapter) => String(chapter.number).startsWith(String(target))).slice(0, SEARCH_LIMIT)
    }

    return chapters.filter((chapter) => chapter.title.toLowerCase().includes(trimmed)).slice(0, SEARCH_LIMIT)
  }, [chapters, query])

  // Chỉ dựng DOM cho khoảng đang xem: truyện vài nghìn chương vẫn nhẹ.
  const visible = results ?? ranges[activeRange]?.items ?? []

  // Phần lớn chương chỉ có "Chương N" — khi đó lưới số dày đọc nhanh hơn danh
  // sách, còn truyện có đặt tên chương thì danh sách mới truyền tải được nội dung.
  const named = useMemo(
    () => chapters.filter((chapter) => parseChapterTitle(chapter.title, chapter.number).subtitle).length,
    [chapters],
  )
  const asList = chapters.length > 0 && named / chapters.length > 0.3

  if (!chapters.length) {
    return (
      <p className="border-t border-line py-12 text-center text-sm text-ink-mute">
        Chưa có chương nào được tải về.
      </p>
    )
  }

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        {ranges.length > 1 && !results && (
          <div className="-mx-1 flex flex-wrap gap-1">
            {ranges.map((range, index) => {
              const active = index === activeRange
              return (
                <button
                  key={range.start}
                  type="button"
                  onClick={() => setActiveRange(index)}
                  aria-pressed={active}
                  className={`tabular relative px-3 py-1.5 text-xs transition-colors duration-300 ease-out ${
                    active ? 'text-plum' : 'text-ink-mute hover:text-ink'
                  }`}
                >
                  {range.start}–{range.end}
                  <span
                    aria-hidden
                    className={`absolute inset-x-2 bottom-0.5 h-px origin-left bg-plum transition-transform duration-400 ease-out ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              )
            })}
          </div>
        )}

        <div className="w-full sm:w-52">
          <label htmlFor="chapter-search" className="sr-only">
            Tìm chương
          </label>
          <input
            id="chapter-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Số chương hoặc tên…"
            className="field py-2 text-sm"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-mute">Không có chương nào khớp.</p>
      ) : asList ? (
        <ul className="mt-1">
          {visible.map((chapter) => {
            const { subtitle } = parseChapterTitle(chapter.title, chapter.number)
            const active = chapter.id === currentChapterId
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  onClick={() => onSelect(chapter)}
                  aria-current={active ? 'true' : undefined}
                  className={`group flex w-full items-baseline gap-4 border-b border-line px-2 py-3 text-left transition-colors duration-300 ease-out hover:bg-blush-wash/70 ${
                    active ? 'bg-plum-dim' : ''
                  }`}
                >
                  <span
                    className={`tabular w-10 shrink-0 text-xs ${active ? 'text-plum' : 'text-ink-mute'}`}
                  >
                    {chapter.number}
                  </span>
                  <span
                    className={`min-w-0 flex-1 truncate text-sm transition-colors duration-300 ease-out ${
                      active ? 'text-plum-deep' : 'text-ink-dim group-hover:text-ink'
                    }`}
                  >
                    {subtitle || `Chương ${chapter.number}`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
          {visible.map((chapter) => {
            const active = chapter.id === currentChapterId
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSelect(chapter)}
                aria-current={active ? 'true' : undefined}
                aria-label={`Chương ${chapter.number}`}
                className={`tabular rounded-sm border py-2.5 text-center text-[0.8125rem] transition-colors duration-300 ease-out ${
                  active
                    ? 'border-plum bg-plum-dim font-medium text-plum-deep'
                    : 'border-line text-ink-dim hover:border-line-strong hover:bg-blush-wash hover:text-ink'
                }`}
              >
                {chapter.number}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
