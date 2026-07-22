import { useEffect, useState } from 'react'
import { getSessions, syncWithServer } from '../lib/statsStore'
import type { ReadingSession } from '../lib/readingStats'

/** Nạp nhật ký phiên đọc cho trang thống kê.
 *
 *  Hiển thị ngay từ localStorage (không chờ mạng), rồi đồng bộ với server ở nền:
 *  kéo về nếu máy này chưa có gì, hoặc đẩy phần còn thiếu lên. */
export function useReadingStats() {
  const [sessions, setSessions] = useState<ReadingSession[]>(getSessions)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    let alive = true
    setSyncing(true)
    syncWithServer()
      .then((merged) => {
        if (alive) setSessions(merged)
      })
      .finally(() => {
        if (alive) setSyncing(false)
      })
    return () => {
      alive = false
    }
  }, [])

  return { sessions, syncing }
}
