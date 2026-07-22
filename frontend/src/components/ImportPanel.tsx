import { Cover } from './ui/Cover'
import { formatNumber, parseDescription, parseGenres } from '../lib/format'
import type { NovelMeta } from '../types'

interface ImportPanelProps {
  url: string
  meta: NovelMeta | null
  busy: boolean
  onUrlChange: (value: string) => void
  onImport: () => void
  onTestImport: () => void
  onSave: () => void
}

const SOURCES = ['truyenfull.vn', 'metruyencv.com', 'bachngocsach.com']

export function ImportPanel({
  url,
  meta,
  busy,
  onUrlChange,
  onImport,
  onTestImport,
  onSave,
}: ImportPanelProps) {
  const parsed = meta ? parseDescription(meta.description) : null
  const genres = meta ? parseGenres(meta.genres, 5) : []

  return (
    <div className="shell pb-24 pt-28 sm:pt-32">
      <div className="max-w-2xl">
        <div className="flex items-center gap-3">
          <span aria-hidden className="h-px w-7 bg-plum/45" />
          <p className="eyebrow">Thêm vào kệ</p>
        </div>
        <h1 className="mt-4 font-display text-[clamp(1.9rem,4.6vw,3rem)] font-medium leading-[1.1] tracking-[-0.015em] text-ink">
          Thêm một truyện mới
        </h1>
        <p className="mt-4 max-w-prose text-[0.9375rem] leading-[1.8] text-ink-dim">
          Dán đường dẫn trang truyện vào đây. Trang sẽ đọc thông tin trước cho xem lại, ưng thì
          mới tải hết các chương về.
        </p>
      </div>

      <form
        className="mt-10 max-w-3xl"
        onSubmit={(event) => {
          event.preventDefault()
          onImport()
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="url"
            value={url}
            onChange={(event) => onUrlChange(event.target.value)}
            placeholder="https://truyenfull.vn/ten-truyen"
            aria-label="Đường dẫn truyện"
            className="field flex-1"
          />
          <button type="submit" disabled={busy || !url.trim()} className="btn btn-primary shrink-0">
            {busy ? 'Đang đọc…' : 'Đọc metadata'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-mute">
          <span>Nguồn hỗ trợ: {SOURCES.join(' · ')}</span>
          <button
            type="button"
            onClick={onTestImport}
            className="text-ink-dim underline decoration-line-strong underline-offset-4 transition-colors duration-300 ease-out hover:text-plum"
          >
            Dùng dữ liệu mẫu
          </button>
        </div>
      </form>

      {meta && parsed && (
        <section data-reveal-immediate className="mt-16 border-t border-line-strong pt-10">
          <div className="grid gap-8 sm:grid-cols-[160px_1fr] sm:gap-10">
            <div className="w-[38vw] max-w-[160px] sm:w-full">
              <span aria-hidden className="sr-only" />
              <Cover src={meta.cover_url} title={meta.title} width={380} priority />
            </div>

            <div className="min-w-0">
              <p className="eyebrow">Đã tìm thấy</p>
              <h2 className="mt-3 font-display text-[clamp(1.6rem,3.5vw,2.25rem)] leading-tight text-ink">
                {meta.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-dim">
                {meta.author && <span>{meta.author}</span>}
                <span className="tabular">{formatNumber(meta.chapters.length)} chương</span>
                {parsed.rating && (
                  <span className="tabular text-plum/85">{parsed.rating.score.toFixed(1)}/10</span>
                )}
              </div>

              {genres.length > 0 && (
                <div className="mt-3 flex flex-wrap">
                  {genres.map((genre) => (
                    <span key={genre} className="tag">
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              {parsed.text && (
                <p className="mt-5 max-w-[60ch] text-sm leading-[1.8] text-ink-mute">
                  {parsed.text.length > 420 ? `${parsed.text.slice(0, 420).trimEnd()}…` : parsed.text}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button type="button" onClick={onSave} disabled={busy} className="btn btn-primary">
                  Lưu và tải chương
                </button>
                <span className="text-xs text-ink-mute">
                  Chương được tải nền, bạn có thể đọc ngay khi chương đầu về tới.
                </span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
