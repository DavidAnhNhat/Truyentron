export type ReaderTheme = 'light' | 'dark' | 'sepia'
export type ReaderFont = 'noto-serif' | 'georgia' | 'times'
export type ReaderWidthPreset = 'narrow' | 'medium' | 'wide' | 'full'
export type ReaderBreakpoint = 'mobile' | 'tablet' | 'desktop'

export interface ReaderSettings {
  fontFamily: ReaderFont
  fontSize: number
  theme: ReaderTheme
  /** Người đọc đã tự bấm chọn giao diện đọc hay chưa. Chưa bấm thì trang đọc
   *  đi theo chế độ sáng/tối chung; bấm rồi thì lựa chọn đó được giữ nguyên. */
  themeExplicit: boolean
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

/** Mỗi giao diện mang theo màu nhấn riêng thay vì dùng chung màu mận của trang.
 *  Mận trên nền đêm gần như chìm hẳn, còn hồng trên nền giấy thì mất hút — nên
 *  vạch tiến độ và gạch chỉ đầu chương phải đổi màu theo nền. */
export const READER_THEMES: Record<
  ReaderTheme,
  { background: string; color: string; accent: string; label: string }
> = {
  light: { background: '#FDF8F5', color: '#46242B', accent: '#773F47', label: 'Sáng' },
  dark: { background: '#241419', color: '#E9D8DA', accent: '#E8A0BE', label: 'Đêm' },
  sepia: { background: '#F7EFE4', color: '#463527', accent: '#8A4A52', label: 'Giấy cũ' },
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

/** Giao diện đọc thực sự được dùng.
 *
 *  Bật nền tối cho cả trang rồi mở một chương ra mà gặp nền kem chói mắt thì
 *  hỏng hẳn cảm giác — nên khi người đọc chưa tự chọn, trang đọc đi theo chế
 *  độ chung: tối thì "Đêm", sáng thì "Giấy cũ". */
export function resolveReaderTheme(settings: ReaderSettings, darkSite: boolean): ReaderTheme {
  if (settings.themeExplicit) return settings.theme
  return darkSite ? 'dark' : 'sepia'
}

export function migrateWidthToPreset(width?: number): ReaderWidthPreset {
  if (width == null) return 'medium'
  if (width <= 720) return 'narrow'
  if (width <= 900) return 'medium'
  if (width <= 960) return 'wide'
  return 'full'
}
