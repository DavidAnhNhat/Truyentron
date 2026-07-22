import { useMemo, useState } from 'react'
import { useReadingStats } from '../hooks/useReadingStats'
import {
  bucketSessions,
  formatDuration,
  hourHistogram,
  readingStreak,
  summarize,
  topNovels,
  windowStart,
  RANGE_CONFIG,
  type StatsRange,
} from '../lib/readingStats'
import { formatNumber } from '../lib/format'
import { RankBars, VBarChart, type RankItem, type VBar } from './StatsCharts'

type Metric = 'time' | 'chapters' | 'words'

const RANGE_ORDER: StatsRange[] = ['day', 'week', 'month']
const WINDOW_LABEL: Record<StatsRange, string> = {
  day: '30 ngày qua',
  week: '12 tuần qua',
  month: '12 tháng qua',
}

const METRICS: { key: Metric; label: string }[] = [
  { key: 'time', label: 'Thời gian' },
  { key: 'chapters', label: 'Chương' },
  { key: 'words', label: 'Số chữ' },
]

export function StatsView() {
  const { sessions } = useReadingStats()
  const [range, setRange] = useState<StatsRange>('day')
  const [metric, setMetric] = useState<Metric>('time')

  // Mọi số liệu (trừ chuỗi ngày) đều thu về đúng cửa sổ đang xem để cả trang
  // kể cùng một câu chuyện.
  const windowed = useMemo(
    () => sessions.filter((s) => s.startedAt >= windowStart(range)),
    [sessions, range],
  )

  const buckets = useMemo(() => bucketSessions(windowed, range), [windowed, range])
  const summary = useMemo(() => summarize(windowed), [windowed])
  const streak = useMemo(() => readingStreak(sessions), [sessions])
  const lifetime = useMemo(() => summarize(sessions), [sessions])

  const bars: VBar[] = useMemo(
    () =>
      buckets.map((b) => {
        if (metric === 'chapters') {
          return { label: b.label, fullLabel: b.fullLabel, value: b.chapters, valueText: `${b.chapters} chương` }
        }
        if (metric === 'words') {
          return {
            label: b.label,
            fullLabel: b.fullLabel,
            value: b.words,
            valueText: `${formatNumber(b.words)} chữ`,
          }
        }
        return { label: b.label, fullLabel: b.fullLabel, value: b.activeMs, valueText: formatDuration(b.activeMs) }
      }),
    [buckets, metric],
  )

  const hourBars: VBar[] = useMemo(() => {
    const hours = hourHistogram(windowed)
    return hours.map((ms, h) => ({
      label: `${h}h`,
      fullLabel: `${h}:00 – ${h}:59`,
      value: ms,
      valueText: formatDuration(ms),
    }))
  }, [windowed])

  const rank: RankItem[] = useMemo(
    () =>
      topNovels(windowed, 5).map((n) => ({
        key: n.novelId ?? n.title,
        title: n.title,
        subtitle: `${n.chapters} chương`,
        valueText: formatDuration(n.activeMs),
        value: n.activeMs,
      })),
    [windowed],
  )

  const hasData = sessions.length > 0

  return (
    <section className="shell pb-20 pt-24 sm:pt-28">
      <header className="max-w-[46ch]">
        <div className="flex items-center gap-3">
          <span aria-hidden className="h-px w-7 bg-plum/45" />
          <p className="eyebrow">Nhật ký đọc</p>
        </div>
        <h1 className="mt-5 font-display text-[clamp(2rem,5vw,3rem)] font-medium leading-[1.1] tracking-[-0.015em] text-ink">
          Trứng đã đọc những gì
        </h1>
        <p className="mt-4 text-[0.9375rem] leading-[1.8] text-ink-dim">
          Mỗi chương đọc được ghi lại lặng lẽ — chỉ mình Trứng xem. Thời gian tính theo lúc thật
          sự đang đọc, không tính lúc để đó đi chỗ khác.
        </p>
      </header>

      {!hasData ? (
        <EmptyState />
      ) : (
        <>
          {/* Bộ chọn khoảng thời gian — điều khiển chính, đứng trên mọi biểu đồ */}
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Segmented
              options={RANGE_ORDER.map((r) => ({ key: r, label: RANGE_CONFIG[r].label }))}
              value={range}
              onChange={setRange}
              ariaLabel="Chọn khoảng thời gian"
            />
            <span className="text-xs text-ink-mute">{WINDOW_LABEL[range]}</span>
          </div>

          {/* Bốn ô số liệu tổng của cửa sổ đang xem */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatTile label="Thời gian đọc" value={formatDuration(summary.activeMs)} sub={`${summary.activeDays} ngày có đọc`} />
            <StatTile label="Chương đã đọc" value={formatNumber(summary.chapters)} sub={`${summary.novels} truyện`} />
            <StatTile
              label="Tốc độ đọc"
              value={summary.speed != null ? formatNumber(summary.speed) : '—'}
              sub={summary.speed != null ? 'chữ/phút · thường thấy' : 'chưa đủ dữ liệu'}
            />
            <StatTile label="Chuỗi ngày đọc" value={`${streak.current}`} sub={`kỷ lục ${streak.best} ngày`} />
          </div>

          {/* Biểu đồ chính + nút đổi đơn vị đo */}
          <div className="mt-8">
            <div className="mb-3 flex justify-end">
              <Segmented options={METRICS} value={metric} onChange={setMetric} ariaLabel="Đo bằng" small />
            </div>
            <VBarChart title={`Đọc theo ${RANGE_CONFIG[range].label.toLowerCase()}`} bars={bars} />
          </div>

          {/* Khung giờ + top truyện */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <VBarChart title="Khung giờ đọc" bars={hourBars} height={140} labelEvery={6} />
            <section className="rounded-md border border-line bg-surface p-5 sm:p-6">
              <h3 className="mb-5 text-sm font-medium text-ink">Đọc nhiều nhất</h3>
              {rank.length ? (
                <RankBars items={rank} />
              ) : (
                <p className="text-sm text-ink-mute">Chưa có truyện nào trong khoảng này.</p>
              )}
            </section>
          </div>

          {/* Tổng từ trước tới nay */}
          <p className="tabular mt-10 text-center text-xs text-ink-mute">
            Từ trước tới nay · {formatDuration(lifetime.activeMs)} · {formatNumber(lifetime.chapters)} chương ·{' '}
            {formatNumber(lifetime.words)} chữ
          </p>
        </>
      )}
    </section>
  )
}

function StatTile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-md border border-line bg-surface p-4 sm:p-5">
      <p className="eyebrow">{label}</p>
      <p className="tabular mt-2 font-display text-[clamp(1.6rem,4vw,2.1rem)] leading-none text-ink">{value}</p>
      <p className="mt-2 text-xs text-ink-mute">{sub}</p>
    </div>
  )
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  small = false,
}: {
  options: { key: T; label: string }[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  small?: boolean
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface p-1"
    >
      {options.map((option) => {
        const active = option.key === value
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            // Màu chữ khi đang chọn đặt bằng inline style: Tailwind bỏ âm thầm
            // giá trị màu tuỳ ý lồng var() nếu không có type-hint.
            style={active ? { color: 'rgb(var(--bg-page-rgb))' } : undefined}
            className={`rounded-sm font-medium transition-colors duration-300 ease-out ${
              small ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
            } ${active ? 'bg-plum' : 'text-ink-mute hover:text-ink'}`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="mt-12 rounded-md border border-line bg-blush-wash/60 px-6 py-16 text-center">
      <p className="mx-auto max-w-[32ch] font-display text-[clamp(1.3rem,3.4vw,1.7rem)] leading-[1.35] text-ink">
        Chưa có gì để kể ở đây cả.
      </p>
      <p className="mx-auto mt-4 max-w-[38ch] text-sm leading-[1.8] text-ink-dim">
        Đọc vài chương rồi ghé lại — mình sẽ lặng lẽ ghi lại Trứng đã đọc bao lâu, nhanh chậm thế nào,
        và hay đọc vào những giờ nào trong ngày.
      </p>
    </div>
  )
}
