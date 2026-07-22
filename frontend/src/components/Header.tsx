import { useScrollPast } from '../hooks/useScrollPast'
import type { SiteMode } from '../hooks/useSiteTheme'

export type View = 'library' | 'import' | 'stats'

const NAV: { key: View; label: string }[] = [
  { key: 'library', label: 'Thư viện' },
  { key: 'stats', label: 'Thống kê' },
  { key: 'import', label: 'Thêm truyện' },
]

interface HeaderProps {
  view: View
  mode: SiteMode
  onNavigate: (view: View) => void
  onHome: () => void
  onToggleMode: () => void
}

export function Header({ view, mode, onNavigate, onHome, onToggleMode }: HeaderProps) {
  // Trong suốt khi ở đỉnh trang để phần chào liền một mảng; cuộn rồi thì đổi
  // sang nền đục hẳn. Thanh chỉ cao 64px nên không có lý do gì phải nhìn xuyên
  // qua, mà nền đục cũng bỏ luôn lớp backdrop-filter phải tính lại mỗi khung hình.
  const scrolled = useScrollPast(24)

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ease-out ${
        scrolled ? 'border-b border-line bg-base' : 'border-b border-transparent'
      }`}
    >
      {/* gap hẹp lại ở màn hình nhỏ: thêm nút sáng/tối là hàng này vừa đủ chật
          để chữ bị ngắt xuống dòng ở khổ 390px */}
      <div className="shell flex h-16 items-center justify-between gap-3 sm:gap-6">
        <button
          type="button"
          onClick={onHome}
          className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left"
          aria-label="Về trang thư viện"
        >
          {/* Dấu hiệu của trang là quả trứng, nối lại với màn chào mở đầu */}
          <svg
            aria-hidden
            viewBox="0 0 20 24"
            className="h-[1.15rem] w-[0.95rem] shrink-0 transition-transform duration-500 ease-out group-hover:-rotate-6"
          >
            <path
              d="M10 1.4C14.6 1.4 18.2 7.6 18.2 13.2C18.2 18.5 14.5 22.4 10 22.4C5.5 22.4 1.8 18.5 1.8 13.2C1.8 7.6 5.4 1.4 10 1.4Z"
              fill="rgb(var(--blush-rgb))"
              stroke="rgb(var(--plum-rgb))"
              strokeOpacity="0.75"
              strokeWidth="1.5"
            />
          </svg>
          <span className="font-display text-[1.3rem] leading-none tracking-[0.005em] text-ink">
            Góc nhỏ
          </span>
        </button>

        <nav className="flex items-center gap-1">
          <ModeToggle mode={mode} onToggle={onToggleMode} />

          {NAV.map((item) => {
            const active = view === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                aria-current={active ? 'page' : undefined}
                className="relative shrink-0 whitespace-nowrap px-2 py-2 text-[0.8125rem] font-medium tracking-[0.03em] transition-colors duration-300 ease-out sm:px-3"
              >
                <span className={active ? 'text-ink' : 'text-ink-mute hover:text-ink'}>{item.label}</span>
                {/* Gạch chân là chỉ báo trang hiện tại, không phải trang trí */}
                <span
                  aria-hidden
                  className={`absolute inset-x-2 bottom-1 h-[1.5px] origin-left rounded-full bg-plum transition-transform duration-500 ease-out sm:inset-x-3 ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

/** Nút bật/tắt nền tối. Chỉ một nút đổi qua lại, không phải menu ba lựa chọn:
 *  lần đầu trang đã tự đi theo cài đặt của máy rồi, nên cái còn thiếu chỉ là
 *  cách đổi ý ngay lúc đó. */
function ModeToggle({ mode, onToggle }: { mode: SiteMode; onToggle: () => void }) {
  const dark = mode === 'dark'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={dark}
      aria-label={dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
      title={dark ? 'Nền sáng' : 'Nền tối'}
      className="flex h-9 w-8 shrink-0 items-center justify-center rounded-sm text-ink-mute transition-colors duration-300 ease-out hover:bg-blush-wash hover:text-ink sm:mr-1 sm:w-9"
    >
      <svg
        viewBox="0 0 20 20"
        className="h-[1.05rem] w-[1.05rem]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        aria-hidden
      >
        {dark ? (
          // Trăng khuyết: cắt bằng một cung tròn thứ hai thay vì tô đầy
          <path d="M16 12.4A6.8 6.8 0 0 1 7.6 4a6.9 6.9 0 1 0 8.4 8.4Z" strokeLinejoin="round" />
        ) : (
          <>
            <circle cx="10" cy="10" r="3.6" />
            <path d="M10 1.8v1.6M10 16.6v1.6M18.2 10h-1.6M3.4 10H1.8M15.8 4.2l-1.1 1.1M5.3 14.7l-1.1 1.1M15.8 15.8l-1.1-1.1M5.3 5.3 4.2 4.2" />
          </>
        )}
      </svg>
    </button>
  )
}
