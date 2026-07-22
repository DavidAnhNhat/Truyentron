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
  onSavePosition: () => void
}

/** Bảng điều khiển nằm ngay trên trang đọc nên phải dùng đúng bộ màu của
 *  giao diện đang chọn — nếu cố định một tông, mở bảng ở nền sáng sẽ chói mắt.
 *  Màu chữ/nền lấy từ theme, còn trạng thái "đang chọn" thể hiện bằng cách đảo
 *  nền–chữ: cách này tương phản tốt trên cả ba giao diện, khác với việc tô màu
 *  nhấn (đồng thau trên nền trắng không đủ tương phản). */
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
  onSavePosition,
}: ReaderSettingsProps) {
  const theme = READER_THEMES[settings.theme]
  const themes = Object.entries(READER_THEMES) as [ReaderTheme, (typeof READER_THEMES)[ReaderTheme]][]
  const widthPresets = Object.entries(READER_WIDTH_PRESETS) as [
    ReaderWidthPreset,
    (typeof READER_WIDTH_PRESETS)[ReaderWidthPreset],
  ][]

  // Viền lấy màu chữ của giao diện nhưng hạ độ đậm, để đường kẻ ở mức "chỉ"
  // chứ không cạnh tranh với nội dung. Màu theme luôn là hex 6 ký tự nên nối
  // thêm cặp alpha là hợp lệ.
  const hairline = `${theme.color}30`
  const divider = `${theme.color}1f`
  const selected = { backgroundColor: theme.color, color: theme.background }
  const unselected = { borderColor: hairline }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="border px-3.5 py-2 text-[0.8125rem] font-medium transition-opacity duration-300 ease-out hover:opacity-70"
        style={{ borderColor: hairline, borderRadius: 5, opacity: isOpen ? 1 : 0.8 }}
      >
        Tùy chỉnh
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Tùy chỉnh đọc"
          className="absolute right-0 z-50 mt-2 w-[min(21rem,calc(100vw-2rem))] border p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]"
          style={{ backgroundColor: theme.background, color: theme.color, borderColor: divider, borderRadius: 5 }}
        >
          <div className="mb-5 flex items-baseline justify-between">
            <h4 className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] opacity-60">
              Tùy chỉnh đọc
            </h4>
            <button
              type="button"
              onClick={onReset}
              className="text-xs underline underline-offset-4 opacity-55 transition-opacity duration-300 ease-out hover:opacity-100"
            >
              Đặt lại
            </button>
          </div>

          <div className="space-y-5">
            <Group label="Giao diện">
              <div className="flex gap-2">
                {themes.map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onThemeChange(key)}
                    aria-pressed={settings.theme === key}
                    className="flex-1 border-2 px-2 py-2.5 text-xs font-medium transition-transform duration-300 ease-out active:translate-y-px"
                    style={{
                      background: item.background,
                      color: item.color,
                      borderColor: settings.theme === key ? theme.color : 'transparent',
                      borderRadius: 5,
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </Group>

            <Group label="Font chữ">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(READER_FONT_LABELS) as ReaderFont[]).map((font) => (
                  <Choice
                    key={font}
                    active={settings.fontFamily === font}
                    onClick={() => onFontFamilyChange(font)}
                    selectedStyle={selected}
                    unselectedStyle={unselected}
                  >
                    {READER_FONT_LABELS[font]}
                  </Choice>
                ))}
              </div>
            </Group>

            <Group label="Độ rộng vùng đọc">
              <div className="grid grid-cols-2 gap-1.5">
                {widthPresets.map(([key, preset]) => (
                  <Choice
                    key={key}
                    active={settings.widthPreset === key}
                    onClick={() => onWidthPresetChange(key)}
                    selectedStyle={selected}
                    unselectedStyle={unselected}
                    block
                  >
                    <span className="block">{preset.label}</span>
                    <span className="tabular block text-[10px] opacity-60">
                      {breakpoint === 'mobile' && key !== 'full' ? 'Tự động 100%' : preset.description}
                    </span>
                  </Choice>
                ))}
              </div>
              {breakpoint === 'tablet' && (
                <p className="mt-2 text-[11px] opacity-55">
                  Trên tablet giới hạn {READER_LIMITS.tabletMaxPx}px, trừ chế độ toàn màn hình.
                </p>
              )}
            </Group>

            <div className="grid grid-cols-2 gap-4">
              <Stepper
                borderColor={hairline}
                label="Cỡ chữ"
                value={`${settings.fontSize}px`}
                onDecrease={() => onFontSizeChange(-1)}
                onIncrease={() => onFontSizeChange(1)}
                decreaseDisabled={settings.fontSize <= READER_LIMITS.fontSize.min}
                increaseDisabled={settings.fontSize >= READER_LIMITS.fontSize.max}
              />
              <Stepper
                borderColor={hairline}
                label="Giãn dòng"
                value={settings.lineHeight.toFixed(1)}
                onDecrease={() => onLineHeightChange(-READER_LIMITS.lineHeight.step)}
                onIncrease={() => onLineHeightChange(READER_LIMITS.lineHeight.step)}
                decreaseDisabled={settings.lineHeight <= READER_LIMITS.lineHeight.min}
                increaseDisabled={settings.lineHeight >= READER_LIMITS.lineHeight.max}
              />
            </div>

            <div className="border-t pt-4" style={{ borderColor: divider }}>
              <button
                type="button"
                onClick={onSavePosition}
                className="w-full border py-2.5 text-xs font-medium transition-opacity duration-300 ease-out hover:opacity-70"
                style={{ borderColor: hairline, borderRadius: 5 }}
              >
                Lưu vị trí lên máy chủ
              </button>
              <p className="mt-2 text-[11px] leading-relaxed opacity-50">
                Vị trí đọc luôn được nhớ trên máy này. Lưu lên máy chủ để đọc tiếp ở thiết bị khác.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[0.625rem] font-semibold uppercase tracking-[0.18em] opacity-50">{label}</p>
      {children}
    </div>
  )
}

function Choice({
  active,
  onClick,
  children,
  selectedStyle,
  unselectedStyle,
  block = false,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  selectedStyle: React.CSSProperties
  unselectedStyle: React.CSSProperties
  block?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`border px-3 py-2 text-xs font-medium transition-colors duration-300 ease-out ${
        block ? 'text-left' : ''
      } ${active ? '' : 'opacity-70 hover:opacity-100'}`}
      style={{
        borderRadius: 5,
        ...(active ? { ...selectedStyle, borderColor: 'transparent' } : unselectedStyle),
      }}
    >
      {children}
    </button>
  )
}

function Stepper({
  label,
  value,
  borderColor,
  onDecrease,
  onIncrease,
  decreaseDisabled,
  increaseDisabled,
}: {
  label: string
  value: string
  borderColor: string
  onDecrease: () => void
  onIncrease: () => void
  decreaseDisabled: boolean
  increaseDisabled: boolean
}) {
  return (
    <div>
      <p className="mb-2 text-[0.625rem] font-semibold uppercase tracking-[0.18em] opacity-50">{label}</p>
      <div className="flex items-center border" style={{ borderColor, borderRadius: 5 }}>
        <StepButton label="−" onClick={onDecrease} disabled={decreaseDisabled} />
        <span className="tabular flex-1 text-center text-xs">{value}</span>
        <StepButton label="+" onClick={onIncrease} disabled={increaseDisabled} />
      </div>
    </div>
  )
}

function StepButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label === '−' ? 'Giảm' : 'Tăng'}
      className="px-3 py-2 text-sm transition-opacity duration-300 ease-out hover:opacity-60 disabled:cursor-not-allowed disabled:opacity-25"
    >
      {label}
    </button>
  )
}
