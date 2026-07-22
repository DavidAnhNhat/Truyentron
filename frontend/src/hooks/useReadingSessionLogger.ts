import { useEffect, useRef } from 'react'
import { newSessionId, upsertSession } from '../lib/statsStore'
import type { ReadingSession } from '../lib/readingStats'
import type { Chapter, Novel } from '../types'

/** Ghi lại thời gian đọc thực của từng chương để dựng thống kê.
 *
 *  "Thực" nghĩa là chỉ tính lúc tab đang hiện VÀ người đọc còn thao tác: ẩn tab
 *  đi pha trà hay để yên trang cả tiếng thì không được cộng dồn, nếu không tốc
 *  độ đọc sẽ bị bóp méo thảm hại.
 *
 *  Một phiên = một lượt mở một chương. Nó được chốt điểm (ghi tạm) mỗi khi ẩn
 *  tab, và chốt hẳn khi chuyển chương hoặc rời trang đọc. Mọi lần ghi dùng chung
 *  một id nên kho lưu (upsert theo id) không đếm trùng. */

const TICK_MS = 5_000
/** Không thao tác quá ngần này thì coi như đã rời đi, ngừng cộng giờ. */
const IDLE_MS = 120_000
/** Ngắn hơn mức này thì bỏ, coi như mở nhầm/lướt qua. */
const MIN_SESSION_MS = 8_000
/** Trần cho mỗi nhịp: chặn cú nhảy khổng lồ khi máy vừa thức khỏi ngủ. */
const MAX_TICK_MS = 15_000

function countWords(content?: string): number {
  if (!content) return 0
  const trimmed = content.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

interface RunningSession extends ReadingSession {}

export function useReadingSessionLogger({
  active,
  novel,
  chapter,
}: {
  active: boolean
  novel: Novel | null
  chapter: Chapter | null
}) {
  const runningRef = useRef<RunningSession | null>(null)
  const lastTickRef = useRef(Date.now())
  const lastActivityRef = useRef(Date.now())

  // ── Bộ đếm giờ + lắng nghe thao tác, dựng một lần rồi đọc qua ref ──
  useEffect(() => {
    const markActivity = () => {
      lastActivityRef.current = Date.now()
    }

    const tick = () => {
      const now = Date.now()
      const since = now - lastTickRef.current
      lastTickRef.current = now
      const running = runningRef.current
      if (!running) return
      if (document.visibilityState !== 'visible') return
      if (now - lastActivityRef.current > IDLE_MS) return
      running.activeMs += Math.min(since, MAX_TICK_MS)
    }

    /** Ghi tạm phiên đang chạy để đóng tab bất chợt không mất dữ liệu. */
    const checkpoint = () => {
      const running = runningRef.current
      if (running && running.activeMs >= MIN_SESSION_MS) {
        upsertSession({ ...running })
      }
    }

    const onVisibility = () => {
      // Không tính quãng ẩn tab vào giờ đọc: nhích mốc nhịp về hiện tại.
      lastTickRef.current = Date.now()
      if (document.visibilityState === 'visible') {
        lastActivityRef.current = Date.now()
      } else {
        checkpoint()
      }
    }

    const interval = window.setInterval(tick, TICK_MS)
    const activityEvents = ['scroll', 'keydown', 'pointerdown', 'wheel', 'touchstart'] as const
    activityEvents.forEach((event) => window.addEventListener(event, markActivity, { passive: true }))
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', checkpoint)

    return () => {
      window.clearInterval(interval)
      activityEvents.forEach((event) => window.removeEventListener(event, markActivity))
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', checkpoint)
      // Gỡ hook (hiếm — nó sống suốt phiên): chốt hẳn phiên đang dang dở.
      const running = runningRef.current
      if (running && running.activeMs >= MIN_SESSION_MS) upsertSession({ ...running })
    }
  }, [])

  // ── Vòng đời phiên theo chương đang đọc ──────────────────────────
  useEffect(() => {
    if (!active || !chapter) return

    runningRef.current = {
      id: newSessionId(),
      novelId: novel?.id ?? null,
      novelTitle: novel?.title ?? '',
      chapterId: chapter.id,
      chapterNumber: chapter.number,
      words: countWords(chapter.content),
      activeMs: 0,
      startedAt: Date.now(),
    }
    lastTickRef.current = Date.now()
    lastActivityRef.current = Date.now()

    // Dọn dẹp chạy khi đổi chương HOẶC khi rời trang đọc (active=false): chốt
    // hẳn phiên vừa rồi trước khi phiên mới bắt đầu.
    return () => {
      const running = runningRef.current
      if (running && running.activeMs >= MIN_SESSION_MS) upsertSession({ ...running })
      runningRef.current = null
    }
  }, [active, chapter?.id, novel?.id])
}
