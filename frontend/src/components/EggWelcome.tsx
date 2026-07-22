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
            {/* Vỏ trứng nâu: sáng bóng chếch trên bên trái, sẫm dần xuống đáy —
                dùng gradient toả tròn để quả trứng có khối tròn thật. */}
            <radialGradient id="vo-trung" cx="0.38" cy="0.32" r="0.85">
              <stop offset="0%" stopColor="#f4dcbc" />
              <stop offset="42%" stopColor="#d8ab7a" />
              <stop offset="78%" stopColor="#c1905f" />
              <stop offset="100%" stopColor="#a97844" />
            </radialGradient>
          </defs>

          {/* Bóng đổ mềm ngay dưới chân trứng, để nó có chỗ đứng */}
          <ellipse cx="50" cy="99" rx="23" ry="3.5" fill="#5a3b1f" opacity="0.12" />

          <path
            d="M50 6C71 6 87 33 87 57.5C87 79.5 70.5 96 50 96C29.5 96 13 79.5 13 57.5C13 33 29 6 50 6Z"
            fill="url(#vo-trung)"
            stroke="#8a6038"
            strokeOpacity="0.3"
            strokeWidth="1.2"
          />

          {/* Vệt sáng bóng chếch trên bên trái — làm vỏ trứng long lanh */}
          <ellipse cx="37" cy="34" rx="8.5" ry="12" fill="#ffffff" opacity="0.5" transform="rotate(-20 37 34)" />

          {/* Đốm lấm tấm như vỏ trứng gà, né vùng mặt cho gọn */}
          <g fill="#9c6a3d" opacity="0.26">
            <circle cx="30" cy="50" r="1.2" />
            <circle cx="70" cy="40" r="1.1" />
            <circle cx="66" cy="72" r="1.4" />
            <circle cx="34" cy="68" r="1" />
            <circle cx="62" cy="84" r="1.5" />
            <circle cx="40" cy="26" r="0.9" />
            <circle cx="72" cy="58" r="1.1" />
          </g>

          {/* ── Khuôn mặt ᴥ ──────────────────────────────────── */}
          <g className="egg-eyes" fill="#2a1c12">
            <rect x="39.7" y="45" width="4.6" height="9" rx="2.3" />
            <rect x="55.7" y="45" width="4.6" height="9" rx="2.3" />
          </g>
          <path
            d="M40 57C40 64 47 66 50 60C53 66 60 64 60 57"
            fill="none"
            stroke="#2a1c12"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* ── Nơ hồng đậu trên vai phải, hơi nghiêng cho tinh nghịch ── */}
          <g transform="rotate(-12 70 21)">
            {/* Hai dải đuôi nơ buông xuống */}
            <path d="M69 24L66 38L70 35Z" fill="#ef97ba" stroke="#db77a4" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M72 24L75 38L71 35Z" fill="#ef97ba" stroke="#db77a4" strokeWidth="0.8" strokeLinejoin="round" />
            {/* Hai cánh nơ */}
            <path
              d="M70 21C63 12 54 13 56 22C54 30 63 29 70 21Z"
              fill="#f6a5c6"
              stroke="#db77a4"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M70 21C77 12 86 13 84 22C86 30 77 29 70 21Z"
              fill="#f6a5c6"
              stroke="#db77a4"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Nút nơ ở giữa */}
            <rect x="67.4" y="16.8" width="5.2" height="8.4" rx="2.5" fill="#ea8cb4" stroke="#db77a4" strokeWidth="0.8" />
          </g>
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
