import { useEffect, useState } from 'react'

const DAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']

function hhmm(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

interface ClockProps {
  /** Nền và mực của trình đọc.
   *
   *  Trang chính bỏ trống cả hai để dùng token, vốn đã tự đổi theo chế độ
   *  sáng/tối. Trình đọc thì phải truyền vào: giao diện đọc (Sáng/Đêm/Giấy cũ)
   *  do người đọc tự chọn, lại đặt bằng style nội tuyến trên .reader-root —
   *  mà đồng hồ nằm ngoài thẻ đó nên không thừa kế được gì từ nó. */
  background?: string
  color?: string
}

/** Đồng hồ nhỏ ở góc dưới bên phải. */
export function Clock({ background, color }: ClockProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer: number

    // Hẹn đúng tới đầu phút kế tiếp rồi tự hẹn lại, thay vì đếm mỗi giây: số
    // phút hiển thị đổi đúng lúc nó thật sự đổi, và mỗi phút chỉ thức dậy một lần.
    const schedule = () => {
      const delay = 60_000 - (Date.now() % 60_000)
      timer = window.setTimeout(() => {
        setNow(new Date())
        schedule()
      }, delay)
    }

    schedule()
    return () => window.clearTimeout(timer)
  }, [])

  const label = `${DAYS[now.getDay()]}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}`

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-30 select-none sm:bottom-5 sm:right-6"
      style={{ color: color ?? 'rgb(var(--text-primary-rgb))' }}
    >
      <time
        dateTime={now.toISOString()}
        title={label}
        className="tabular block rounded-sm border px-2.5 py-1.5 text-[0.8125rem] leading-none tracking-[0.08em]"
        style={{
          // Viền và nền pha từ chính màu chữ đang có, nên đồng hồ hợp tông ở cả
          // ba giao diện đọc lẫn hai chế độ của trang mà không cần bảng màu riêng.
          borderColor: 'color-mix(in srgb, currentColor 16%, transparent)',
          backgroundColor: background ?? 'rgb(var(--bg-primary-rgb))',
          opacity: 0.62,
        }}
      >
        {hhmm(now)}
      </time>
    </div>
  )
}
