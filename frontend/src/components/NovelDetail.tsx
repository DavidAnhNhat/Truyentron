import { useState } from 'react'
import { ChapterPanel } from './ChapterPanel'
import { Cover } from './ui/Cover'
import { formatNumber, parseChapterTitle, parseDescription, parseGenres, relativeTime } from '../lib/format'
import type { ReadingRecord } from '../hooks/useReadingHistory'
import type { Chapter, Novel } from '../types'

interface NovelDetailProps {
  novel: Novel
  chapters: Chapter[]
  record?: ReadingRecord
  loading: boolean
  onBack: () => void
  onRead: (chapter: Chapter) => void
  onContinue: () => void
}

const DESCRIPTION_PREVIEW = 380

export function NovelDetail({
  novel,
  chapters,
  record,
  loading,
  onBack,
  onRead,
  onContinue,
}: NovelDetailProps) {
  const [expanded, setExpanded] = useState(false)
  const { text: description, rating } = parseDescription(novel.description)
  // Chỉ lấy 4: càng về cuối chuỗi cào được thì thể loại càng lệch khỏi truyện.
  const genres = parseGenres(novel.genres, 4)
  const long = description.length > DESCRIPTION_PREVIEW

  return (
    <div className="shell pb-24 pt-24 sm:pt-28">
      <button
        type="button"
        onClick={onBack}
        className="btn btn-quiet -ml-3 mb-10 text-[0.8125rem] text-ink-mute hover:text-ink"
      >
        ← Thư viện
      </button>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-3">
          <div className="w-[42vw] max-w-[220px] lg:sticky lg:top-24 lg:w-full lg:max-w-none">
            <div className="relative">
              <span aria-hidden className="absolute -left-px top-0 z-10 h-full w-[2px] bg-plum/55" />
              <Cover
                src={novel.cover_url}
                title={novel.title}
                width={520}
                priority
                className="shadow-[0_18px_42px_-22px_rgb(119_63_71_/_0.45)]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-9">
          <h1 className="font-display text-[clamp(2rem,5vw,3.25rem)] leading-[1.08] tracking-[-0.02em] text-ink">
            {novel.title}
          </h1>

          {novel.author && <p className="mt-3 text-sm text-ink-dim">{novel.author}</p>}

          {/* Dải số liệu ngăn bằng đường kẻ dọc — kiểu trình bày của trang tra cứu */}
          <dl className="mt-7 flex flex-wrap items-stretch gap-y-4 border-y border-line py-5">
            <Stat label="Số chương" value={formatNumber(novel.chapter_count)} />
            {rating && <Stat label="Đánh giá" value={`${rating.score.toFixed(1)}`} accent />}
            {rating && <Stat label="Lượt đánh giá" value={formatNumber(rating.votes)} />}
            {novel.status && <Stat label="Trạng thái" value={novel.status} />}
          </dl>

          {genres.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-x-0 gap-y-2">
              {genres.map((genre) => (
                <span key={genre} className="tag">
                  {genre}
                </span>
              ))}
            </div>
          )}

          {description && (
            <div className="mt-7 max-w-[68ch]">
              <p className="text-[0.9375rem] leading-[1.8] text-ink-dim">
                {expanded || !long ? description : `${description.slice(0, DESCRIPTION_PREVIEW).trimEnd()}…`}
              </p>
              {long && (
                <button
                  type="button"
                  onClick={() => setExpanded((value) => !value)}
                  className="mt-3 text-[0.8125rem] text-plum transition-colors duration-300 ease-out hover:text-plum-deep"
                >
                  {expanded ? 'Thu gọn' : 'Đọc tiếp giới thiệu'}
                </button>
              )}
            </div>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onContinue}
              disabled={loading || chapters.length === 0}
              className="btn btn-primary"
            >
              {record ? `Đọc tiếp chương ${record.chapterNumber}` : 'Đọc từ đầu'}
            </button>
            {record && (
              <span className="text-xs text-ink-mute">
                {parseChapterTitle(record.chapterTitle, record.chapterNumber).full} ·{' '}
                {relativeTime(record.updatedAt)}
              </span>
            )}
          </div>

          <section className="mt-16">
            <div className="mb-6 flex items-center gap-3">
              <span aria-hidden className="h-px w-7 bg-plum/45" />
              <h2 className="eyebrow">Danh sách chương</h2>
            </div>
            {loading ? (
              <p className="border-t border-line py-12 text-center text-sm text-ink-mute">
                Đang tải danh sách chương…
              </p>
            ) : (
              <ChapterPanel chapters={chapters} currentChapterId={record?.chapterId} onSelect={onRead} />
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-[7rem] flex-1 border-l border-line px-5 first:border-l-0 first:pl-0">
      <dt className="eyebrow text-[0.625rem]">{label}</dt>
      <dd
        className={`tabular mt-1.5 font-display text-xl ${accent ? 'text-plum' : 'text-ink'}`}
      >
        {value}
      </dd>
    </div>
  )
}
