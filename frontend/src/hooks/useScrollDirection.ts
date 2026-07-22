import { useEffect, useState } from 'react'

/** Ẩn thanh công cụ khi cuộn xuống, hiện lại khi cuộn lên.
 *
 *  Đọc trong rAF và chỉ setState khi trạng thái thực sự đổi, nên trong suốt
 *  một lượt cuộn dài component không hề re-render. */
export function useToolbarVisibility(hideAfter = 120): boolean {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    let lastY = window.scrollY
    let ticking = false

    const evaluate = () => {
      ticking = false
      const y = window.scrollY
      const delta = y - lastY

      // Ngưỡng nhỏ để rung tay hoặc đà cuộn không làm thanh nhấp nháy.
      if (Math.abs(delta) < 6) return
      lastY = y

      const next = y < hideAfter || delta < 0
      setVisible((prev) => (prev === next ? prev : next))
    }

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(evaluate)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [hideAfter])

  return visible
}
