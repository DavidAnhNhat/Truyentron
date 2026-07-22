import { useEffect } from 'react'

interface ToastProps {
  message: string
  tone: 'info' | 'error'
  onDismiss: () => void
}

/** Thông báo trạng thái đặt ở góc dưới: đủ thấy nhưng không đẩy bố cục,
 *  vì phần lớn thông báo ở đây là tiến trình nền (đang tải, đã lưu…). */
export function Toast({ message, tone, onDismiss }: ToastProps) {
  useEffect(() => {
    // Lỗi cần người dùng tự đóng; thông báo tiến trình thì tự tan.
    if (tone === 'error') return
    const timer = window.setTimeout(onDismiss, 4200)
    return () => window.clearTimeout(timer)
  }, [message, tone, onDismiss])

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      // Trên màn hình nhỏ thông báo chiếm gần trọn bề ngang, nên phải nâng lên
      // khỏi đồng hồ ở góc dưới phải. Từ sm trở lên nó nằm hẳn bên trái, không
      // còn vướng nữa nên trả về sát đáy.
      className="fixed bottom-20 left-1/2 z-[60] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 sm:bottom-5 sm:left-6 sm:translate-x-0"
    >
      <div
        data-reveal-immediate
        className={`flex items-start gap-3 border bg-surface-elevated px-4 py-3 shadow-[0_18px_44px_-18px_rgb(119_63_71_/_0.42)] ${
          tone === 'error' ? 'border-danger/40' : 'border-line-strong'
        }`}
        style={{ borderRadius: 6 }}
      >
        <span
          aria-hidden
          className={`mt-[0.4rem] h-1.5 w-1.5 shrink-0 rounded-full ${
            tone === 'error' ? 'bg-danger' : 'bg-plum'
          }`}
        />
        <p className={`flex-1 text-[0.8125rem] leading-relaxed ${tone === 'error' ? 'text-ink' : 'text-ink-dim'}`}>
          {message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="-mr-1 shrink-0 px-1 text-ink-mute transition-colors duration-300 ease-out hover:text-ink"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
