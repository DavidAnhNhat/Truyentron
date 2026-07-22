import { useEffect, useState } from 'react'

/** Chỉ chào một lần mỗi phiên mở tab. Tải lại trang giữa lúc đang đọc dở thì
 *  không ai muốn ngồi xem lại quả trứng thêm lần nữa. */
const SESSION_KEY = 'da-chao-trung'

/** Trứng lắc xong, nứt một đường, rồi màn chào tan. Khớp với các mốc
 *  animation trong index.css — sửa ở đây thì sửa cả bên đó. */
const HOLD_MS = 1950
const FADE_MS = 620

export function shouldGreet(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return sessionStorage.getItem(SESSION_KEY) !== '1'
  } catch {
    // Chế độ riêng tư chặn sessionStorage: cứ chào, còn hơn là vỡ trang.
    return true
  }
}

interface EggWelcomeProps {
  onDone: () => void
}

/** Màn chào mở đầu: một quả trứng, đúng một câu, dưới hai giây rưỡi.
 *
 *  Không chặn việc tải dữ liệu — thư viện vẫn gọi API bình thường phía sau,
 *  nên lúc màn chào tan là trang đã sẵn sàng chứ không phải bắt đầu tải. */
export function EggWelcome({ onDone }: EggWelcomeProps) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // Không ghi được thì thôi, lần sau chào lại cũng không sao.
    }

    const fade = window.setTimeout(() => setLeaving(true), HOLD_MS)
    const done = window.setTimeout(onDone, HOLD_MS + FADE_MS)
    return () => {
      window.clearTimeout(fade)
      window.clearTimeout(done)
    }
  }, [onDone])

  return (
    <div className="egg-screen" data-leaving={leaving} role="status" aria-label="Đang mở trang">
      <div className="egg-stage">
        <svg className="egg-svg" viewBox="0 0 100 104" aria-hidden focusable="false">
          <defs>
            {/* Vỏ trứng: kem ở đỉnh, hồng phấn đọng lại ở đáy. Màu lấy từ token
                nên ban đêm quả trứng dịu lại thay vì trắng chói giữa nền tối. */}
            <linearGradient id="vo-trung" x1="0.3" y1="0" x2="0.7" y2="1">
              <stop offset="0%" stopColor="var(--egg-top)" />
              <stop offset="58%" stopColor="var(--egg-mid)" />
              <stop offset="100%" stopColor="var(--egg-bottom)" />
            </linearGradient>
          </defs>

          {/* Bóng đổ mềm ngay dưới chân trứng, để nó có chỗ đứng */}
          <ellipse cx="50" cy="99" rx="23" ry="3.5" fill="rgb(var(--egg-line-rgb))" opacity="0.09" />

          <path
            d="M50 6C71 6 87 33 87 57.5C87 79.5 70.5 96 50 96C29.5 96 13 79.5 13 57.5C13 33 29 6 50 6Z"
            fill="url(#vo-trung)"
            stroke="rgb(var(--egg-line-rgb))"
            strokeOpacity="0.22"
            strokeWidth="1.4"
          />

          {/* Vệt sáng nhỏ chếch trên bên trái — đủ để vỏ trứng có khối */}
          <ellipse
            cx="37"
            cy="34"
            rx="8.5"
            ry="12"
            fill="var(--egg-shine)"
            opacity="0.62"
            transform="rotate(-20 37 34)"
          />

          <path
            className="egg-crack"
            d="M24 55L37 46L45 58L57 45L67 56L77 48"
            fill="none"
            stroke="rgb(var(--egg-line-rgb))"
            strokeOpacity="0.4"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="egg-caption">
        <p className="font-display text-[1.6rem] leading-none text-ink">Trứng ơi</p>
        <p className="mt-3 text-[0.8125rem] tracking-[0.04em] text-ink-mute">đang mở cửa…</p>
      </div>

      <div className="egg-thread" aria-hidden />
    </div>
  )
}
