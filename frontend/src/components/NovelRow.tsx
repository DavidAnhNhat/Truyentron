import { useState } from 'react'
import { Cover } from './ui/Cover'
import { formatNumber, parseDescription, parseGenres } from '../lib/format'
import type { ReadingRecord } from '../hooks/useReadingHistory'
import type { Novel } from '../types'

interface NovelRowProps {
  novel: Novel
  index: number
  record?: ReadingRecord
  onOpen: (novel: Novel) => void
  onDelete: (novel: Novel) => void
}

/** Một dòng trong chỉ mục thư viện.
 *  Bố cục theo lối mục lục sách: số thứ tự và ảnh bìa bên trái, khối thông tin
 *  ở giữa, số chương neo bên phải như số trang — đọc tốt từ 2 truyện đến 200. */
export function NovelRow({ novel, index, record, onOpen, onDelete }: NovelRowProps) {
  const [confirming, setConfirming] = useState(false)
  const { text: description, rating } = parseDescription(novel.description)
  const genres = parseGenres(novel.genres, 3)
  const percent =
    record && novel.chapter_count > 0
      ? Math.min(100, Math.round((record.chapterNumber / novel.chapter_count) * 100))
      : 0

  return (
    <article
      data-reveal
      style={{ '--reveal-delay': `${Math.min(index, 6) * 60}ms` } as React.CSSProperties}
      className="group relative border-t border-line transition-colors duration-400 ease-out hover:bg-blush-wash/60"
    >
      {/* Vạch mận ở mép trái: phản hồi hover đủ rõ mà không cần đổ bóng */}
      <span
        aria-hidden
        className="absolute left-0 top-[-1px] h-[calc(100%+1px)] w-[2px] origin-top scale-y-0 bg-plum transition-transform duration-500 ease-out group-hover:scale-y-100"
      />

      <div className="flex items-start gap-4 py-6 pl-4 pr-2 sm:gap-7 sm:py-8 sm:pl-8 sm:pr-4">
        <span className="tabular hidden w-8 shrink-0 pt-1 text-sm text-ink-mute transition-colors duration-400 ease-out group-hover:text-plum sm:block">
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="w-[76px] shrink-0 overflow-hidden sm:w-[104px]">
          <Cover
            src={novel.cover_url}
            title={novel.title}
            width={240}
            className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-4">
            <h3 className="min-w-0 font-display text-[1.3rem] leading-snug text-ink transition-colors duration-300 ease-out group-hover:text-plum-deep sm:text-[1.55rem]">
              <button type="button" onClick={() => onOpen(novel)} className="text-left">
                {/* Trải rộng vùng bấm ra cả dòng mà vẫn giữ đúng ngữ nghĩa nút */}
                <span className="absolute inset-0" aria-hidden />
                {novel.title}
              </button>
            </h3>

            <div className="relative z-10 shrink-0 sm:hidden">
              <DeleteControl
                novel={novel}
                confirming={confirming}
                setConfirming={setConfirming}
                onDelete={onDelete}
              />
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-ink-dim">
            {/* Trên desktop số chương chuyển sang cột phải nên bỏ ở đây */}
            <span className="tabular sm:hidden">{formatNumber(novel.chapter_count)} chương</span>
            {rating && <span className="tabular text-plum/85">{rating.score.toFixed(1)}/10</span>}
            {genres.length > 0 && (
              <span className="flex min-w-0 flex-wrap">
                {genres.map((genre) => (
                  <span key={genre} className="tag">
                    {genre}
                  </span>
                ))}
              </span>
            )}
          </div>

          {description && (
            <p className="mt-3 hidden max-w-[58ch] text-[0.875rem] leading-relaxed text-ink-dim sm:line-clamp-2">
              {description}
            </p>
          )}

          {record && (
            <div className="mt-4 flex max-w-[14rem] items-center gap-3 sm:hidden">
              <div className="h-[3px] flex-1 rounded-full bg-blush/55">
                <div
                  className="h-[3px] origin-left rounded-full bg-plum/80"
                  style={{ transform: `scaleX(${percent / 100})` }}
                />
              </div>
              <span className="tabular shrink-0 text-xs text-ink-mute">Ch. {record.chapterNumber}</span>
            </div>
          )}
        </div>

        {/* Cột phải neo số chương như số trang trong mục lục, và là chỗ đặt
            tiến độ đọc cùng nút xóa trên màn hình rộng */}
        <div className="hidden w-[9.5rem] shrink-0 flex-col items-end self-stretch border-l border-line pl-7 sm:flex">
          <div className="text-right">
            <p className="tabular font-display text-2xl leading-none text-ink-dim transition-colors duration-400 ease-out group-hover:text-ink">
              {formatNumber(novel.chapter_count)}
            </p>
            <p className="eyebrow mt-1.5 text-[0.5625rem]">chương</p>
          </div>

          {record && (
            <div className="mt-5 w-full">
              <div className="h-[3px] w-full rounded-full bg-blush/55">
                <div
                  className="h-[3px] origin-left rounded-full bg-plum"
                  style={{ transform: `scaleX(${percent / 100})` }}
                />
              </div>
              <p className="tabular mt-2 text-right text-[0.6875rem] text-ink-mute">
                Đọc tới chương {record.chapterNumber}
              </p>
            </div>
          )}

          <div className="relative z-10 mt-auto pt-4">
            <DeleteControl
              novel={novel}
              confirming={confirming}
              setConfirming={setConfirming}
              onDelete={onDelete}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

function DeleteControl({
  novel,
  confirming,
  setConfirming,
  onDelete,
}: {
  novel: Novel
  confirming: boolean
  setConfirming: (value: boolean) => void
  onDelete: (novel: Novel) => void
}) {
  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            setConfirming(false)
            onDelete(novel)
          }}
          className="btn btn-quiet px-2 py-1.5 text-xs text-danger hover:bg-danger/10 hover:text-danger"
        >
          Xóa hẳn
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn btn-quiet px-2 py-1.5 text-xs">
          Hủy
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Xóa ${novel.title}`}
      // Thiết bị cảm ứng không có hover nên ở màn hình nhỏ nút luôn hiện
      className="btn btn-quiet px-2 py-1.5 text-xs opacity-100 transition-opacity duration-300 ease-out sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
    >
      Xóa
    </button>
  )
}
