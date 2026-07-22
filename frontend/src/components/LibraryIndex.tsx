import { NovelRow } from './NovelRow'
import { useReveal } from '../hooks/useReveal'
import { formatNumber } from '../lib/format'
import type { ReadingRecord } from '../hooks/useReadingHistory'
import type { Novel } from '../types'

interface LibraryIndexProps {
  novels: Novel[]
  history: Record<number, ReadingRecord>
  search: string
  loading: boolean
  totalChapters: number
  onSearchChange: (value: string) => void
  onOpen: (novel: Novel) => void
  onDelete: (novel: Novel) => void
  onImport: () => void
}

export function LibraryIndex({
  novels,
  history,
  search,
  loading,
  totalChapters,
  onSearchChange,
  onOpen,
  onDelete,
  onImport,
}: LibraryIndexProps) {
  const containerRef = useReveal<HTMLElement>([novels])

  return (
    <section ref={containerRef} className="shell pb-24 pt-4">
      {/* Đầu mục: nhãn nhỏ, tiêu đề, số liệu — cùng nhịp với phần đầu trang */}
      <div className="flex flex-col gap-6 border-b border-line-strong pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span aria-hidden className="h-px w-7 bg-plum/45" />
            <p className="eyebrow">Tủ sách</p>
          </div>
          <h2 className="mt-4 font-display text-[clamp(1.8rem,3.8vw,2.5rem)] font-medium leading-tight text-ink">
            Tất cả truyện
          </h2>
          <p className="tabular mt-2 text-sm text-ink-mute">
            {formatNumber(novels.length)} truyện · {formatNumber(totalChapters)} chương đã lưu
          </p>
        </div>

        <div className="w-full sm:w-64">
          <label htmlFor="library-search" className="sr-only">
            Tìm truyện
          </label>
          <input
            id="library-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Tìm tên, tác giả…"
            className="field"
          />
        </div>
      </div>

      {novels.length > 0 ? (
        <div>
          {novels.map((novel, index) => (
            <NovelRow
              key={novel.id}
              novel={novel}
              index={index}
              record={history[novel.id]}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
          <div className="border-t border-line" />
        </div>
      ) : (
        <EmptyState loading={loading} searching={Boolean(search)} onImport={onImport} />
      )}
    </section>
  )
}

function EmptyState({
  loading,
  searching,
  onImport,
}: {
  loading: boolean
  searching: boolean
  onImport: () => void
}) {
  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-ink-mute">Đang tải thư viện…</div>
    )
  }

  return (
    <div className="border-t border-line py-24 text-center">
      <p className="font-display text-2xl text-ink">
        {searching ? 'Không tìm thấy truyện nào' : 'Tủ sách còn trống'}
      </p>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink-dim">
        {searching
          ? 'Thử một từ khoá khác, hoặc xoá ô tìm kiếm để xem lại toàn bộ.'
          : 'Dán đường dẫn một truyện từ nguồn được hỗ trợ, rồi kê nó lên kệ.'}
      </p>
      {!searching && (
        <button type="button" onClick={onImport} className="btn btn-ghost mt-8">
          Nhập truyện đầu tiên
        </button>
      )}
    </div>
  )
}
