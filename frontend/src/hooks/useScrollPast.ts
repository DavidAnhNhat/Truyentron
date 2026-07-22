import { useEffect, useState } from 'react'

/** Cho biết trang đã cuộn quá `threshold` hay chưa.
 *  Đọc scrollY trong rAF và chỉ setState khi trạng thái đổi, nên listener này
 *  không gây re-render mỗi khung hình. */
export function useScrollPast(threshold = 24): boolean {
  const [past, setPast] = useState(false)

  useEffect(() => {
    let ticking = false

    const evaluate = () => {
      ticking = false
      setPast((prev) => {
        const next = window.scrollY > threshold
        return next === prev ? prev : next
      })
    }

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(evaluate)
    }

    evaluate()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  return past
}
