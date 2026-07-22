import { useCallback, useEffect, useState } from 'react'

export type SiteMode = 'light' | 'dark'

const STORAGE_KEY = 'giao-dien-trang'

/** Màu thanh trạng thái trình duyệt trên di động, khớp với --bg-primary. */
const THEME_COLOR: Record<SiteMode, string> = {
  light: '#FDF8F5',
  dark: '#1A1215',
}

function readStored(): SiteMode | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === 'light' || raw === 'dark' ? raw : null
  } catch {
    return null
  }
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
}

/** Chế độ sáng/tối của toàn trang.
 *
 *  Lần đầu vào thì theo cài đặt của máy; một khi đã tự bấm chọn thì lựa chọn đó
 *  thắng và được nhớ lại. Chỉ khi CHƯA từng bấm, trang mới đi theo máy — kể cả
 *  lúc máy đổi giữa chừng, ví dụ tới giờ hệ thống tự chuyển sang nền tối. */
export function useSiteTheme() {
  const [mode, setMode] = useState<SiteMode>(() =>
    readStored() ?? (systemPrefersDark() ? 'dark' : 'light'),
  )

  // Ghi thẳng lên <html> chứ không phải một thẻ bọc trong React: token nằm ở
  // :root, và nền của <body> phải đổi theo kể cả ở vùng trang bị cuộn quá đà.
  useEffect(() => {
    document.documentElement.dataset.theme = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode])
  }, [mode])

  useEffect(() => {
    if (readStored()) return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = (event: MediaQueryListEvent) => setMode(event.matches ? 'dark' : 'light')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Không ghi được thì phiên này vẫn đúng, chỉ là lần sau không nhớ.
      }
      return next
    })
  }, [])

  return { mode, toggle }
}
