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
import type { Chapter, Novel } from '../types'

interface ChapterReaderProps {
  novel: Novel | null
  chapter: Chapter
  paragraphs: string[]
  settings: ReaderSettings
  breakpoint: ReaderBreakpoint
  canGoPrevious: boolean
  canGoNext: boolean
  onPrevious: () => void
  onNext: () => void
  onSaveProgress: (position: number) => void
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
  onPrevious,
  onNext,
  onSaveProgress,
  onFontFamilyChange,
  onThemeChange,
  onFontSizeChange,
  onWidthPresetChange,
  onLineHeightChange,
  onResetSettings,
}: ChapterReaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const contentRef = useRef<HTMLElement>(null)
  const theme = READER_THEMES[settings.theme]

  const { maxWidth, isFullWidth } = useMemo(
    () => getEffectiveReaderWidth(settings.widthPreset, breakpoint),
    [settings.widthPreset, breakpoint],
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [chapter.id])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (settingsOpen && !target.closest('[data-reader-settings]')) {
        setSettingsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [settingsOpen])

  return (
    <div
      className={`reader-root ${isFullWidth ? 'reader-root--full' : ''}`}
      style={{ backgroundColor: theme.background, color: theme.color }}
    >
      <header
        className="sticky top-0 z-40 border-b border-black/5 backdrop-blur-md"
        style={{ backgroundColor: `${theme.background}ee`, color: theme.color }}
      >
        <div className="reader-toolbar mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm uppercase tracking-widest opacity-60">{novel?.title}</p>
            <h2 className="truncate text-lg font-semibold sm:text-2xl">{chapter.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2" data-reader-settings>
            <button
              type="button"
              onClick={() => onSaveProgress(window.scrollY)}
              className="rounded-full border border-current/20 px-4 py-2 text-sm font-medium transition hover:bg-black/5 sm:text-base"
            >
              Lưu vị trí
            </button>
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
            />
          </div>
        </div>
      </header>

      <main className={`reader-main ${isFullWidth ? 'reader-main--full' : ''}`}>
        <article
          ref={contentRef}
          className="reader-content"
          style={{
            fontFamily: READER_FONTS[settings.fontFamily],
            fontSize: `${settings.fontSize}px`,
            maxWidth,
            lineHeight: settings.lineHeight,
            color: theme.color,
          }}
        >
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'reader-paragraph reader-paragraph-first' : 'reader-paragraph'}>
                {paragraph}
              </p>
            ))
          ) : (
            <p className="reader-paragraph reader-paragraph-first opacity-60">Chương chưa có nội dung.</p>
          )}
        </article>
      </main>

      <footer
        className="border-t border-black/5 py-6"
        style={{ backgroundColor: theme.background, color: theme.color }}
      >
        <div className="reader-toolbar mx-auto flex flex-col items-center gap-4 px-4 sm:flex-row sm:justify-between sm:px-8">
          <button
            type="button"
            disabled={!canGoPrevious}
            onClick={onPrevious}
            className="w-full rounded-2xl border border-current/20 px-7 py-3.5 text-base font-medium transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            ← Chương trước
          </button>
          <span className="text-base opacity-60">
            Chương {chapter.number}
          </span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={onNext}
            className="w-full rounded-2xl border border-current/20 px-7 py-3.5 text-base font-medium transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            Chương sau →
          </button>
        </div>
      </footer>
    </div>
  )
}
