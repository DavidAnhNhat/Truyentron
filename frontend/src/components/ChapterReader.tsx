import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getEffectiveReaderWidth,
  READER_FONTS,
  READER_THEMES,
  type ReaderBreakpoint,
  type ReaderFont,
  type ReaderSettings,
  type ReaderTheme,
  type ReaderWidthPreset,
} from '../types/reader'
import { ReaderSettingsPanel } from './ReaderSettings'
import { useToolbarVisibility } from '../hooks/useScrollDirection'
import { parseChapterTitle } from '../lib/format'
import type { Chapter, Novel } from '../types'

interface ChapterReaderProps {
  novel: Novel | null
  chapter: Chapter
  paragraphs: string[]
  settings: ReaderSettings
  breakpoint: ReaderBreakpoint
  canGoPrevious: boolean
  canGoNext: boolean
  isLoading?: boolean
  chapterIndex: number
  chapterTotal: number
  /** Vị trí cuộn đã lưu của đúng chương này, nếu có. */
  restoreScroll?: number
  onBack: () => void
  onPrevious: () => void
  onNext: () => void
  onSaveProgress: (position: number) => void
  onScrollPosition: (position: number) => void
  onFontFamilyChange: (font: ReaderFont) => void
  onThemeChange: (theme: ReaderTheme) => void
  onFontSizeChange: (delta: number) => void
  onWidthPresetChange: (preset: ReaderWidthPreset) => void
  onLineHeightChange: (delta: number) => void
  onResetSettings: () => void
}

export function ChapterReader({
  novel,
  chapter,
  paragraphs,
  settings,
  breakpoint,
  canGoPrevious,
  canGoNext,
  isLoading = false,
  chapterIndex,
  chapterTotal,
  restoreScroll,
  onBack,
  onPrevious,
  onNext,
  onSaveProgress,
  onScrollPosition,
  onFontFamilyChange,
  onThemeChange,
  onFontSizeChange,
  onWidthPresetChange,
  onLineHeightChange,
  onResetSettings,
}: ChapterReaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const progressRef = useRef<HTMLDivElement>(null)
  const theme = READER_THEMES[settings.theme]
  const toolbarVisible = useToolbarVisibility()
  const { subtitle } = parseChapterTitle(chapter.title, chapter.number)

  const { maxWidth, isFullWidth } = useMemo(
    () => getEffectiveReaderWidth(settings.widthPreset, breakpoint),
    [settings.widthPreset, breakpoint],
  )

  // Giữ callback trong ref để listener cuộn không phải gắn/gỡ mỗi lần render.
  const onScrollPositionRef = useRef(onScrollPosition)
  onScrollPositionRef.current = onScrollPosition

  // Vị trí khôi phục chỉ có nghĩa ở lần đầu mở chương. Nó đi theo nhật ký đọc,
  // mà nhật ký lại được ghi đè liên tục trong lúc cuộn — nếu để nguyên trong
  // mảng phụ thuộc thì mọi lượt render vì lý do khác (mở bảng cài đặt, hiện
  // toast, bấm chuyển chương) đều kích hoạt lại effect và kéo người đọc ngược
  // về vị trí đã ghi trước đó tới một giây.
  const restoreScrollRef = useRef(restoreScroll)
  restoreScrollRef.current = restoreScroll

  useEffect(() => {
    const target = restoreScrollRef.current
    // 'auto' thay vì 'smooth': smooth-scroll từ cuối trang dài rất giật trên iPad Safari
    if (target && target > 0) {
      // Chờ hết một khung hình để nội dung chương đã lên khuôn rồi mới nhảy tới,
      // nếu không trang chưa đủ cao và trình duyệt sẽ kẹp vị trí về đáy hiện tại.
      const raf = requestAnimationFrame(() => window.scrollTo({ top: target, behavior: 'auto' }))
      return () => cancelAnimationFrame(raf)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [chapter.id])

  // Vạch tiến độ và việc ghi nhớ vị trí dùng chung một listener, cập nhật trực
  // tiếp qua transform nên cuộn không kéo theo re-render nào của React.
  useEffect(() => {
    let ticking = false

    const update = () => {
      ticking = false
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`
      }
      onScrollPositionRef.current(window.scrollY)
    }

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [chapter.id])

  useEffect(() => {
    if (!settingsOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('[data-reader-settings]')) setSettingsOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [settingsOpen])

  return (
    <div
      className={`reader-root ${isFullWidth ? 'reader-root--full' : ''}`}
      style={{ backgroundColor: theme.background, color: theme.color }}
    >
      {/* Tiến độ chương: một vạch mảnh chạy suốt mép trên, đủ để định vị mà
          không chiếm chỗ như thanh trượt */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px]">
        <div
          ref={progressRef}
          className="reader-progress h-full"
          style={{ backgroundColor: theme.accent, transform: 'scaleX(0)' }}
        />
      </div>

      <header
        className="sticky top-0 z-40 border-b transition-transform duration-500 ease-out"
        style={{
          backgroundColor: theme.background,
          color: theme.color,
          borderColor: `${theme.color}1a`,
          transform: toolbarVisible ? 'translateY(0)' : 'translateY(-100%)',
        }}
      >
        <div className="reader-toolbar mx-auto flex items-center gap-3 px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 text-sm opacity-60 transition-opacity duration-300 ease-out hover:opacity-100"
            aria-label="Về mục lục truyện"
          >
            ← <span className="hidden sm:inline">Mục lục</span>
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[0.6875rem] uppercase tracking-[0.18em] opacity-45">
              {novel?.title}
            </p>
            <h2 className="truncate text-sm font-medium sm:text-base">
              {subtitle ? `Chương ${chapter.number} · ${subtitle}` : `Chương ${chapter.number}`}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2" data-reader-settings>
            <span className="tabular hidden text-xs opacity-45 sm:inline">
              {chapterIndex + 1}/{chapterTotal}
            </span>
            <ReaderSettingsPanel
              settings={settings}
              breakpoint={breakpoint}
              isOpen={settingsOpen}
              onToggle={() => setSettingsOpen((open) => !open)}
              onFontFamilyChange={onFontFamilyChange}
              onThemeChange={onThemeChange}
              onFontSizeChange={onFontSizeChange}
              onWidthPresetChange={onWidthPresetChange}
              onLineHeightChange={onLineHeightChange}
              onReset={onResetSettings}
              onSavePosition={() => {
                onSaveProgress(window.scrollY)
                setSettingsOpen(false)
              }}
            />
          </div>
        </div>
      </header>

      <main className={`reader-main ${isFullWidth ? 'reader-main--full' : ''}`}>
        <article
          className="reader-content"
          style={{
            fontFamily: READER_FONTS[settings.fontFamily],
            fontSize: `${settings.fontSize}px`,
            maxWidth,
            lineHeight: settings.lineHeight,
            color: theme.color,
          }}
        >
          {/* Mở đầu chương như trang sách: số chương, một vạch, rồi tên chương */}
          <header className="mb-[2.2em]" style={{ fontSize: '1rem' }}>
            <p className="text-[0.6875rem] uppercase tracking-[0.22em] opacity-45">
              Chương {chapter.number}
            </p>
            <div className="my-3 h-px w-10" style={{ backgroundColor: theme.accent, opacity: 0.8 }} />
            {subtitle && (
              <h1
                className="font-display leading-tight"
                style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', color: theme.color }}
              >
                {subtitle}
              </h1>
            )}
          </header>

          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className={index === 0 ? 'reader-paragraph reader-paragraph-first' : 'reader-paragraph'}
              >
                {paragraph}
              </p>
            ))
          ) : (
            <p className="reader-paragraph reader-paragraph-first opacity-60">Chương chưa có nội dung.</p>
          )}
        </article>
      </main>

      <footer className="border-t py-8" style={{ borderColor: `${theme.color}1a` }}>
        <div className="reader-toolbar mx-auto flex flex-col items-center gap-4 px-4 sm:flex-row sm:justify-between sm:px-8">
          <NavButton
            direction="prev"
            disabled={!canGoPrevious || isLoading}
            onClick={onPrevious}
            themeColor={theme.color}
          />
          <span className="tabular text-sm opacity-50">
            {isLoading ? 'Đang tải chương…' : `${chapterIndex + 1} / ${chapterTotal}`}
          </span>
          <NavButton
            direction="next"
            disabled={!canGoNext || isLoading}
            onClick={onNext}
            themeColor={theme.color}
          />
        </div>
        <p className="mt-6 text-center text-xs opacity-35">Dùng phím ← → để chuyển chương</p>
      </footer>
    </div>
  )
}

function NavButton({
  direction,
  disabled,
  onClick,
  themeColor,
}: {
  direction: 'prev' | 'next'
  disabled: boolean
  onClick: () => void
  themeColor: string
}) {
  const isPrev = direction === 'prev'
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full border px-7 py-3.5 text-sm font-medium transition-opacity duration-300 ease-out hover:opacity-65 disabled:cursor-not-allowed disabled:opacity-25 sm:w-auto"
      style={{ borderColor: `${themeColor}33`, borderRadius: 5 }}
    >
      {isPrev ? '← Chương trước' : 'Chương sau →'}
    </button>
  )
}
