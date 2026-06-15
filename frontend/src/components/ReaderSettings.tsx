import {
  READER_FONT_LABELS,
  READER_LIMITS,
  READER_THEMES,
  READER_WIDTH_PRESETS,
  type ReaderFont,
  type ReaderSettings,
  type ReaderTheme,
  type ReaderWidthPreset,
} from '../types/reader'

interface ReaderSettingsProps {
  settings: ReaderSettings
  breakpoint: 'mobile' | 'tablet' | 'desktop'
  isOpen: boolean
  onToggle: () => void
  onFontFamilyChange: (font: ReaderFont) => void
  onThemeChange: (theme: ReaderTheme) => void
  onFontSizeChange: (delta: number) => void
  onWidthPresetChange: (preset: ReaderWidthPreset) => void
  onLineHeightChange: (delta: number) => void
  onReset: () => void
}

function ControlButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  )
}

export function ReaderSettingsPanel({
  settings,
  breakpoint,
  isOpen,
  onToggle,
  onFontFamilyChange,
  onThemeChange,
  onFontSizeChange,
  onWidthPresetChange,
  onLineHeightChange,
  onReset,
}: ReaderSettingsProps) {
  const themes = Object.entries(READER_THEMES) as [ReaderTheme, (typeof READER_THEMES)[ReaderTheme]][]
  const widthPresets = Object.entries(READER_WIDTH_PRESETS) as [
    ReaderWidthPreset,
    (typeof READER_WIDTH_PRESETS)[ReaderWidthPreset],
  ][]

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="rounded-full border border-current/20 px-4 py-2 text-sm font-medium transition hover:bg-black/5"
        aria-expanded={isOpen}
      >
        Cài đặt đọc
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Tùy chỉnh đọc</h4>
            <button type="button" onClick={onReset} className="text-xs text-slate-500 hover:text-slate-700">
              Đặt lại
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">Độ rộng vùng đọc</label>
              <div className="grid grid-cols-2 gap-2">
                {widthPresets.map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onWidthPresetChange(key)}
                    className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                      settings.widthPreset === key
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span className="block">{preset.label}</span>
                    <span className={`block text-[10px] ${settings.widthPreset === key ? 'text-slate-300' : 'text-slate-500'}`}>
                      {breakpoint === 'mobile' && key !== 'full' ? 'Tự động 100%' : preset.description}
                    </span>
                  </button>
                ))}
              </div>
              {breakpoint === 'tablet' && (
                <p className="mt-2 text-[11px] text-slate-500">Tablet: tối đa 750px (trừ toàn màn hình)</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">Font chữ</label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(READER_FONT_LABELS) as ReaderFont[]).map((font) => (
                  <button
                    key={font}
                    type="button"
                    onClick={() => onFontFamilyChange(font)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      settings.fontFamily === font
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {READER_FONT_LABELS[font]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">Giao diện</label>
              <div className="flex gap-2">
                {themes.map(([key, theme]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onThemeChange(key)}
                    className={`flex-1 rounded-lg border-2 px-2 py-2 text-xs font-medium transition ${
                      settings.theme === key ? 'border-slate-900' : 'border-transparent'
                    }`}
                    style={{ background: theme.background, color: theme.color }}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Cỡ chữ ({settings.fontSize}px)
              </label>
              <div className="flex items-center gap-2">
                <ControlButton label="A−" onClick={() => onFontSizeChange(-1)} disabled={settings.fontSize <= READER_LIMITS.fontSize.min} />
                <ControlButton label="A+" onClick={() => onFontSizeChange(1)} disabled={settings.fontSize >= READER_LIMITS.fontSize.max} />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Khoảng cách dòng ({settings.lineHeight.toFixed(1)})
              </label>
              <div className="flex items-center gap-2">
                <ControlButton
                  label="−"
                  onClick={() => onLineHeightChange(-READER_LIMITS.lineHeight.step)}
                  disabled={settings.lineHeight <= READER_LIMITS.lineHeight.min}
                />
                <ControlButton
                  label="+"
                  onClick={() => onLineHeightChange(READER_LIMITS.lineHeight.step)}
                  disabled={settings.lineHeight >= READER_LIMITS.lineHeight.max}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
