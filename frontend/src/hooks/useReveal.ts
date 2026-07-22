import { useEffect, useRef } from 'react'

/** Hiện dần các phần tử [data-reveal] khi chúng vào khung nhìn.
 *
 *  Một observer duy nhất cho cả cây con, và mỗi phần tử chỉ kích hoạt một lần
 *  rồi bị gỡ khỏi observer — trang không "động đậy" mãi trong lúc cuộn. */
export function useReveal<T extends HTMLElement>(deps: unknown[] = []) {
  const containerRef = useRef<T>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const targets = container.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)')
    if (!targets.length) return

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        }
      },
      // Kích hoạt sớm một chút để phần tử đã hiện xong khi người đọc nhìn tới.
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    )

    targets.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return containerRef
}
