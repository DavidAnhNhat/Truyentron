import { Cover } from './ui/Cover'
import { formatNumber, parseChapterTitle, parseDescription, parseGenres, relativeTime } from '../lib/format'
import type { ReadingRecord } from '../hooks/useReadingHistory'
import type { Novel } from '../types'

interface HeroProps {
  novel: Novel
  record: ReadingRecord | null
  onContinue: () => void
  onOpenNovel: () => void
}

/** Cuốn đang mở dở, đặt ngay dưới lời chào.
 *
 *  Không phải "hero banner": nó là cái kẹp sách nằm trên mặt bàn — bìa nhỏ,
 *  chữ dẫn dắt, và câu hỏi duy nhất nó trả lời là "đọc tiếp từ đâu". */
export function Hero({ novel, record, onContinue, onOpenNovel }: HeroProps) {
  const { text: description, rating } = parseDescription(novel.description)
  const genres = parseGenres(novel.genres, 3)
  const resuming = record?.novelId === novel.id ? record : null
  const percent =
    resuming && novel.chapter_count > 0
      ? Math.min(100, Math.round((resuming.chapterNumber / novel.chapter_count) * 100))
      : 0

  return (
    <section className="shell pb-16 sm:pb-20">
      <div
        data-reveal-immediate
        style={{ '--reveal-delay': '360ms' } as React.CSSProperties}
        className="flex items-center gap-3"
      >
        <span aria-hidden className="h-px w-7 bg-plum/45" />
        <p className="eyebrow">{resuming ? 'Đang đọc dở' : 'Bắt đầu từ đây'}</p>
      </div>

      <div
        data-reveal-immediate
        style={{ '--reveal-delay': '430ms' } as React.CSSProperties}
        className="mt-6 grid gap-7 border-t border-line-strong pt-8 sm:grid-cols-[auto_1fr] sm:gap-9"
      >
        <button
          type="button"
          onClick={onOpenNovel}
          className="group relative block w-[34vw] max-w-[132px] text-left sm:w-[150px] sm:max-w-none"
          aria-label={`Xem ${novel.title}`}
        >
          {/* Gáy sách: một vạch mận mảnh ở cạnh trái bìa */}
          <span aria-hidden className="absolute -left-px top-0 z-10 h-full w-[2px] bg-plum/55" />
          <Cover
            src={novel.cover_url}
            title={novel.title}
            width={360}
            priority
            className="shadow-[0_14px_30px_-18px_rgb(119_63_71_/_0.5)] transition-transform duration-700 ease-out group-hover:-translate-y-1"
          />
        </button>

        <div className="min-w-0">
          <h2 className="font-display text-[clamp(1.7rem,4vw,2.6rem)] font-medium leading-[1.14] tracking-[-0.015em] text-ink">
            <button type="button" onClick={onOpenNovel} className="text-left hover:text-plum-deep">
              {novel.title}
            </button>
          </h2>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.8125rem] text-ink-dim">
            {rating && (
              <span className="tabular flex items-baseline gap-1.5">
                <span className="font-display text-base text-plum">{rating.score.toFixed(1)}</span>
                <span className="text-ink-mute">/ 10</span>
              </span>
            )}
            <span className="tabular">{formatNumber(novel.chapter_count)} chương</span>
            {genres.length > 0 && (
              <span className="flex flex-wrap">
                {genres.map((genre) => (
                  <span key={genre} className="tag">
                    {genre}
                  </span>
                ))}
              </span>
            )}
          </div>

          {description && (
            <p className="mt-5 max-w-[52ch] text-[0.9375rem] leading-[1.8] text-ink-dim">
              {clamp(description, 210)}
            </p>
          )}

          {resuming && (
            <div className="mt-7 max-w-md">
              <div className="flex items-baseline justify-between gap-4 text-xs">
                <span className="truncate text-ink-dim">
                  {parseChapterTitle(resuming.chapterTitle, resuming.chapterNumber).full}
                </span>
                <span className="tabular shrink-0 text-ink-mute">{relativeTime(resuming.updatedAt)}</span>
              </div>
              {/* Vạch tiến độ: rãnh hồng nhạt, phần đã đọc là mận chín */}
              <div className="mt-2.5 h-[3px] w-full rounded-full bg-blush/55">
                <div
                  className="h-[3px] origin-left rounded-full bg-plum transition-transform duration-700 ease-out"
                  style={{ transform: `scaleX(${percent / 100})` }}
                />
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onContinue} className="btn btn-primary">
              {resuming ? `Đọc tiếp chương ${resuming.chapterNumber}` : 'Bắt đầu đọc'}
            </button>
            <button type="button" onClick={onOpenNovel} className="btn btn-ghost">
              Mục lục
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function clamp(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max)}…`
}
