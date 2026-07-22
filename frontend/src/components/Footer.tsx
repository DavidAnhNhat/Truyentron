import { formatNumber } from '../lib/format'

interface FooterProps {
  totalNovels: number
  totalChapters: number
}

export function Footer({ totalNovels, totalChapters }: FooterProps) {
  return (
    <footer className="border-t border-line bg-raised">
      <div className="shell flex flex-col gap-5 py-11 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <p className="font-display text-lg text-ink">Góc nhỏ</p>
          {/* Câu ký tên, đặt đúng một lần và ở chỗ cuối cùng của trang */}
          <p className="mt-1.5 text-xs text-ink-mute">Làm riêng cho Tròn.</p>
        </div>
        <p className="tabular text-xs text-ink-mute">
          {formatNumber(totalNovels)} truyện · {formatNumber(totalChapters)} chương · không quảng cáo
        </p>
      </div>
    </footer>
  )
}
