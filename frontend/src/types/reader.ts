export type ReaderTheme = 'light' | 'dark' | 'sepia'
export type ReaderFont = 'noto-serif' | 'georgia' | 'times'
export type ReaderWidthPreset = 'narrow' | 'medium' | 'wide' | 'full'
export type ReaderBreakpoint = 'mobile' | 'tablet' | 'desktop'

export interface ReaderSettings {
  fontFamily: ReaderFont
  fontSize: number
  theme: ReaderTheme
  widthPreset: ReaderWidthPreset
  lineHeight: number
}

export const READER_STORAGE_KEY = 'reader-settings-v4'

export const READER_FONTS: Record<ReaderFont, string> = {
  'noto-serif': "'Noto Serif', Georgia, 'Times New Roman', serif",
  georgia: "Georgia, 'Times New Roman', serif",
  times: "'Times New Roman', Times, serif",
}

export const READER_FONT_LABELS: Record<ReaderFont, string> = {
  'noto-serif': 'Noto Serif',
  georgia: 'Georgia',
  times: 'Times New Roman',
}

export const READER_THEMES: Record<ReaderTheme, { background: string; color: string; label: string }> = {
  light: { background: '#ffffff', color: '#1a1a1a', label: 'Sáng' },
  dark: { background: '#1a1a2e', color: '#d1d5db', label: 'Tối' },
  sepia: { background: '#f8f3e8', color: '#3a3128', label: 'Sepia' },
}

export const READER_WIDTH_PRESETS: Record<
  ReaderWidthPreset,
  { label: string; desktopPx: number | null; desktopCss: string; description: string }
> = {
  // desktopCss: độ rộng linh hoạt theo màn hình, có chặn trần để không quá dài.
  // desktopPx: dùng cho breakpoint tablet (cần một con số để Math.min với trần tablet).
  narrow: { label: 'Hẹp', desktopPx: 1075, desktopCss: 'min(92vw, 1075px)', description: '≈1075px' },
  medium: { label: 'Vừa', desktopPx: 1350, desktopCss: 'min(90vw, 1350px)', description: '≈1350px' },
  wide: { label: 'Rộng', desktopPx: 1700, desktopCss: 'min(88vw, 1700px)', description: '≈85% màn hình' },
  full: { label: 'Toàn màn hình', desktopPx: null, desktopCss: '100%', description: '100%' },
}

export const READER_LIMITS = {
  fontSize: { min: 20, max: 48, desktop: 35, mobile: 26 },
  lineHeight: { min: 1.8, max: 2.6, default: 2.2, step: 0.1 },
  tabletMaxPx: 950,
} as const

export function getBreakpoint(width: number): ReaderBreakpoint {
  if (width < 768) return 'mobile'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

export function getEffectiveReaderWidth(
  preset: ReaderWidthPreset,
  breakpoint: ReaderBreakpoint,
): { maxWidth: string; isFullWidth: boolean } {
  if (breakpoint === 'mobile') {
    return { maxWidth: '100%', isFullWidth: true }
  }

  if (preset === 'full') {
    return { maxWidth: '100%', isFullWidth: true }
  }

  if (breakpoint === 'tablet') {
    const desktopPx = READER_WIDTH_PRESETS[preset].desktopPx ?? 850
    const tabletPx = Math.min(desktopPx, READER_LIMITS.tabletMaxPx)
    return { maxWidth: `${tabletPx}px`, isFullWidth: false }
  }

  return { maxWidth: READER_WIDTH_PRESETS[preset].desktopCss, isFullWidth: false }
}

export function migrateWidthToPreset(width?: number): ReaderWidthPreset {
  if (width == null) return 'medium'
  if (width <= 720) return 'narrow'
  if (width <= 900) return 'medium'
  if (width <= 960) return 'wide'
  return 'full'
}
