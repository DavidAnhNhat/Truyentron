import { useState } from 'react'

/** Biểu đồ cho trang thống kê — SVG/HTML thuần, không thư viện ngoài.
 *
 *  Chỉ một sắc mận làm màu neo (đã tự đảo sang hồng sáng ở nền tối nhờ token),
 *  cột bám đáy, bo góc đầu, cách nhau vài pixel. Mỗi cột là một mục tiêu di
 *  chuột để hiện tooltip. Chữ luôn mang màu mực, không nhuộm theo màu cột. */

export interface VBar {
  label: string
  fullLabel: string
  value: number
  valueText: string
}

interface VBarChartProps {
  title: string
  bars: VBar[]
  /** Chiều cao vùng vẽ, px. */
  height?: number
  /** Ghi nhãn trục hoành cách mấy cột một lần (mặc định tự liệu). */
  labelEvery?: number
}

export function VBarChart({ title, bars, height = 184, labelEvery }: VBarChartProps) {
  const [hover, setHover] = useState<number | null>(null)

  const max = Math.max(...bars.map((b) => b.value), 0)
  const peak = max > 0 ? bars.find((b) => b.value === max) : undefined
  const step = labelEvery ?? Math.max(1, Math.ceil(bars.length / 8))

  return (
    <section className="rounded-md border border-line bg-surface p-5 sm:p-6">
      <header className="mb-5 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        {peak && (
          <span className="tabular shrink-0 text-xs text-ink-mute">cao nhất · {peak.valueText}</span>
        )}
      </header>

      <div className="relative">
        {/* Vùng cột, đáy là một đường kẻ mảnh để trục liền mạch kể cả khung rỗng */}
        <div
          className="flex items-end gap-[2px] border-b border-line sm:gap-[3px]"
          style={{ height }}
          onMouseLeave={() => setHover(null)}
        >
          {bars.map((bar, i) => {
            const pct = max > 0 && bar.value > 0 ? Math.max(2, (bar.value / max) * 100) : 0
            return (
              <button
                type="button"
                key={i}
                className="group relative flex h-full flex-1 items-end outline-none"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${bar.fullLabel}: ${bar.valueText}`}
              >
                <span
                  className={`w-full rounded-t-[3px] transition-[height,background-color] duration-500 ease-out ${
                    hover === i ? 'bg-plum' : 'bg-plum/70 group-hover:bg-plum'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </button>
            )
          })}
        </div>

        {/* Tooltip: neo theo tâm cột đang trỏ */}
        {hover !== null && (
          <div
            className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-sm border border-line bg-surface-elevated px-2.5 py-1.5 text-center shadow-sm"
            style={{ left: `${((hover + 0.5) / bars.length) * 100}%` }}
          >
            <p className="text-[0.6875rem] text-ink-mute">{bars[hover].fullLabel}</p>
            <p className="tabular mt-0.5 text-xs font-medium text-ink">{bars[hover].valueText}</p>
          </div>
        )}
      </div>

      {/* Nhãn trục hoành, thưa để không chen chúc; khớp lưới cột nhờ cùng flex */}
      <div className="mt-2 flex gap-[2px] sm:gap-[3px]">
        {bars.map((bar, i) => (
          <span
            key={i}
            className="tabular flex-1 overflow-hidden text-center text-[0.625rem] text-ink-mute"
          >
            {i % step === 0 ? bar.label : ''}
          </span>
        ))}
      </div>
    </section>
  )
}

export interface RankItem {
  key: string | number
  title: string
  subtitle: string
  valueText: string
  value: number
}

export function RankBars({ items }: { items: RankItem[] }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-sm text-ink">
              {item.title}
              <span className="ml-2 text-xs text-ink-mute">{item.subtitle}</span>
            </span>
            <span className="tabular shrink-0 text-xs text-ink-dim">{item.valueText}</span>
          </div>
          <div className="mt-2 h-[7px] w-full overflow-hidden rounded-full bg-blush-wash">
            <div
              className="h-full rounded-full bg-plum/80 transition-[width] duration-700 ease-out"
              style={{ width: `${Math.max(3, (item.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
