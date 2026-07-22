import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getBreakpoint,
  migrateWidthToPreset,
  READER_LIMITS,
  READER_STORAGE_KEY,
  type ReaderBreakpoint,
  type ReaderFont,
  type ReaderSettings,
  type ReaderTheme,
  type ReaderWidthPreset,
} from '../types/reader'

function getDefaultFontSize(): number {
  if (typeof window === 'undefined') return READER_LIMITS.fontSize.desktop
  return window.innerWidth < 768 ? READER_LIMITS.fontSize.mobile : READER_LIMITS.fontSize.desktop
}

function createDefaultSettings(): ReaderSettings {
  return {
    fontFamily: 'noto-serif',
    fontSize: getDefaultFontSize(),
    theme: 'sepia',
    themeExplicit: false,
    widthPreset: 'wide',
    lineHeight: READER_LIMITS.lineHeight.default,
  }
}

function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(READER_STORAGE_KEY)
    if (!raw) return createDefaultSettings()
    const parsed = JSON.parse(raw) as Partial<ReaderSettings> & { width?: number }
    const defaults = createDefaultSettings()
    return {
      fontFamily: parsed.fontFamily ?? defaults.fontFamily,
      fontSize: parsed.fontSize ?? defaults.fontSize,
      theme: parsed.theme ?? defaults.theme,
      // Bản lưu cũ chưa có cờ này. Suy ra từ dữ liệu đang có: giao diện khác
      // mặc định thì chắc chắn là do tự chọn, nên giữ nguyên thay vì bất ngờ
      // kéo nó về theo chế độ chung.
      themeExplicit: parsed.themeExplicit ?? (parsed.theme != null && parsed.theme !== defaults.theme),
      widthPreset: parsed.widthPreset ?? (parsed.width != null ? migrateWidthToPreset(parsed.width) : defaults.widthPreset),
      lineHeight: parsed.lineHeight ?? defaults.lineHeight,
    }
  } catch {
    return createDefaultSettings()
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function useReaderSettings() {
  const [settings, setSettings] = useState<ReaderSettings>(loadSettings)
  const [breakpoint, setBreakpoint] = useState<ReaderBreakpoint>(() =>
    typeof window !== 'undefined' ? getBreakpoint(window.innerWidth) : 'desktop',
  )

  useEffect(() => {
    localStorage.setItem(READER_STORAGE_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    const onResize = () => setBreakpoint(getBreakpoint(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      if (patch.fontSize != null) {
        next.fontSize = clamp(patch.fontSize, READER_LIMITS.fontSize.min, READER_LIMITS.fontSize.max)
      }
      if (patch.lineHeight != null) {
        next.lineHeight = clamp(patch.lineHeight, READER_LIMITS.lineHeight.min, READER_LIMITS.lineHeight.max)
      }
      return next
    })
  }, [])

  const resetSettings = useCallback(() => {
    setSettings(createDefaultSettings())
  }, [])

  const effectiveFontSize = useMemo(() => settings.fontSize, [settings.fontSize])

  const isMobile = breakpoint === 'mobile'
  const isTablet = breakpoint === 'tablet'

  const adjustFontSize = useCallback((delta: number) => {
    setSettings((prev) => ({
      ...prev,
      fontSize: clamp(prev.fontSize + delta, READER_LIMITS.fontSize.min, READER_LIMITS.fontSize.max),
    }))
  }, [])

  const adjustLineHeight = useCallback((delta: number) => {
    setSettings((prev) => ({
      ...prev,
      lineHeight: clamp(
        Math.round((prev.lineHeight + delta) * 10) / 10,
        READER_LIMITS.lineHeight.min,
        READER_LIMITS.lineHeight.max,
      ),
    }))
  }, [])

  // Tự bấm chọn một lần là từ đó trang đọc giữ đúng giao diện đó, không còn
  // đổi theo nút sáng/tối của trang nữa.
  const setTheme = useCallback(
    (theme: ReaderTheme) => updateSettings({ theme, themeExplicit: true }),
    [updateSettings],
  )
  const setFontFamily = useCallback((fontFamily: ReaderFont) => updateSettings({ fontFamily }), [updateSettings])
  const setWidthPreset = useCallback(
    (widthPreset: ReaderWidthPreset) => updateSettings({ widthPreset }),
    [updateSettings],
  )

  return {
    settings,
    breakpoint,
    isMobile,
    isTablet,
    effectiveFontSize,
    updateSettings,
    resetSettings,
    adjustFontSize,
    adjustLineHeight,
    setTheme,
    setFontFamily,
    setWidthPreset,
  }
}
