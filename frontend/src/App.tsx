import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChapterReader } from './components/ChapterReader'
import { Clock } from './components/Clock'
import { EggWelcome, shouldGreet } from './components/EggWelcome'
import { Footer } from './components/Footer'
import { Header, type View as NavView } from './components/Header'
import { Hero } from './components/Hero'
import { ImportPanel } from './components/ImportPanel'
import { LibraryIndex } from './components/LibraryIndex'
import { NovelDetail } from './components/NovelDetail'
import { PersonalNote } from './components/PersonalNote'
import { StatsView } from './components/StatsView'
import { Toast } from './components/Toast'
import { Welcome } from './components/Welcome'
import { useReaderSettings } from './hooks/useReaderSettings'
import { useReadingHistory } from './hooks/useReadingHistory'
import { useReadingSessionLogger } from './hooks/useReadingSessionLogger'
import { useSiteTheme } from './hooks/useSiteTheme'
import { READER_THEMES, resolveReaderTheme } from './types/reader'
import { splitChapterParagraphs } from './utils/chapterContent'
import {
  ApiError,
  deleteNovel,
  downloadNovel,
  fetchChapter,
  fetchNovelChapters,
  fetchNovels,
  fetchProgress,
  fetchStats,
  importNovel,
  pingHealth,
  saveNovel,
  saveProgress,
  testImport,
} from './services/api'
import { Chapter, Novel, NovelMeta } from './types'

type View = 'library' | 'import' | 'novel' | 'reader' | 'stats'

/** Chờ người dùng ngừng gõ rồi mới gọi API tìm kiếm. */
const SEARCH_DEBOUNCE_MS = 300

/** Host free tier ngủ sau ~15 phút không request; ping trong lúc đọc để
 *  lượt bấm "chương sau" không phải chờ server thức dậy. */
const KEEPALIVE_INTERVAL_MS = 10 * 60 * 1000

function App() {
  const [view, setView] = useState<View>('library')

  // Màn chào quả trứng. Dữ liệu vẫn tải song song phía sau nên lúc trứng tan
  // là thư viện đã sẵn sàng, không phải lúc đó mới bắt đầu gọi API.
  const [greeting, setGreeting] = useState(shouldGreet)
  // Nhớ lại là phiên này CÓ chào, để trang chính trôi lên nối vào màn chào
  // thay vì hiện phụt ra. Dùng ref vì nó không bao giờ đổi sau lần đầu.
  const greetedThisSession = useRef(greeting)

  const [novels, setNovels] = useState<Novel[]>([])
  const [novelsLoading, setNovelsLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [selectedNovel, setSelectedNovel] = useState<Novel | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [chaptersLoading, setChaptersLoading] = useState(false)
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null)
  const [chapterLoading, setChapterLoading] = useState(false)
  const chapterLoadingRef = useRef(false)

  const [url, setUrl] = useState('')
  const [meta, setMeta] = useState<NovelMeta | null>(null)
  const [busy, setBusy] = useState(false)

  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [stats, setStats] = useState({ total_novels: 0, total_chapters: 0, favorite_count: 0 })

  const { mode, toggle: toggleMode } = useSiteTheme()
  const { history, mostRecent, recordChapter, recordScroll, forget, getRecord } = useReadingHistory()
  const {
    settings: storedReaderSettings,
    breakpoint: readerBreakpoint,
    adjustFontSize,
    adjustLineHeight,
    setTheme,
    setFontFamily,
    setWidthPreset,
    resetSettings,
  } = useReaderSettings()

  // Giao diện đọc chỉ đi theo nút sáng/tối của trang khi người đọc chưa tự chọn.
  const readerSettings = useMemo(
    () => ({ ...storedReaderSettings, theme: resolveReaderTheme(storedReaderSettings, mode === 'dark') }),
    [storedReaderSettings, mode],
  )

  // Vị trí cuộn mới nhất, giữ trong ref để lượt cuộn không gây re-render.
  const lastScrollRef = useRef(0)

  // Ghi lại thời gian đọc từng chương để dựng trang thống kê. Gọi ở đây (trước
  // mọi return) để đúng luật hook; nó tự bật/tắt theo `active`.
  useReadingSessionLogger({
    active: view === 'reader',
    novel: selectedNovel,
    chapter: selectedChapter,
  })

  // ── Tải dữ liệu ────────────────────────────────────────────────

  const loadStats = useCallback(async () => {
    try {
      setStats(await fetchStats())
    } catch {
      // Số liệu chỉ để tham khảo, hỏng thì im lặng bỏ qua.
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  // Tìm kiếm có debounce. requestId chặn phản hồi về trễ ghi đè kết quả mới.
  const searchRequestRef = useRef(0)
  useEffect(() => {
    const requestId = ++searchRequestRef.current
    const timer = window.setTimeout(
      async () => {
        setNovelsLoading(true)
        try {
          const list = await fetchNovels(search)
          if (requestId === searchRequestRef.current) setNovels(list)
        } catch {
          if (requestId === searchRequestRef.current) setError('Không tải được thư viện.')
        } finally {
          if (requestId === searchRequestRef.current) setNovelsLoading(false)
        }
      },
      search ? SEARCH_DEBOUNCE_MS : 0,
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const refreshLibrary = useCallback(async () => {
    try {
      setNovels(await fetchNovels(search))
    } catch {
      setError('Không tải được thư viện.')
    }
  }, [search])

  // ── Điều hướng ─────────────────────────────────────────────────

  useEffect(() => {
    if (view !== 'reader') window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view, selectedNovel?.id])

  useEffect(() => {
    if (view === 'reader' && selectedChapter && selectedNovel) {
      document.title = `Chương ${selectedChapter.number} — ${selectedNovel.title}`
    } else if (view === 'novel' && selectedNovel) {
      document.title = `${selectedNovel.title} — Góc của Tròn`
    } else {
      document.title = 'Góc của Tròn'
    }
  }, [view, selectedNovel, selectedChapter])

  useEffect(() => {
    if (view !== 'reader') return

    // Trình duyệt bóp hoặc dừng hẳn timer ở tab nền và khi khoá màn hình, nên
    // riêng setInterval không giữ nổi máy chủ thức suốt một buổi đọc dài. Ping
    // thêm ngay lúc người dùng quay lại, để máy chủ tỉnh trong lúc họ đọc thay
    // vì bắt họ chờ đúng lúc bấm "chương sau".
    const wake = () => {
      if (document.visibilityState === 'visible') pingHealth().catch(() => {})
    }

    const id = window.setInterval(wake, KEEPALIVE_INTERVAL_MS)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [view])

  // ── Đọc truyện ─────────────────────────────────────────────────

  const flushProgress = useCallback(async () => {
    if (!selectedNovel || !selectedChapter) return
    try {
      await saveProgress(selectedNovel.id, selectedChapter.id, lastScrollRef.current)
    } catch {
      // Không đồng bộ được lên máy chủ thì bản ghi tại máy vẫn còn.
    }
  }, [selectedNovel, selectedChapter])

  /** Máy chủ báo chương không tồn tại — thường vì database đã bị dựng lại dưới
   *  chân phiên đọc. Đồng bộ lại mục lục để trạng thái trên máy khớp thực tế,
   *  thay vì kẹt ở chương cũ và bấm bao nhiêu lần cũng ra đúng lỗi đó. */
  const resyncMissingChapter = useCallback(
    async (novel: Novel) => {
      try {
        const list = await fetchNovelChapters(novel.id)
        setChapters(list)
        setError(
          list.length
            ? 'Chương này không còn trên máy chủ. Mục lục vừa được tải lại.'
            : 'Truyện này không còn chương nào trên máy chủ.',
        )
      } catch {
        // Cả truyện cũng không còn: xoá dấu vết trên máy rồi đưa về thư viện,
        // nếu không nút "đọc tiếp" sẽ cứ trỏ mãi vào thứ đã biến mất.
        forget(novel.id)
        setSelectedNovel(null)
        setSelectedChapter(null)
        setChapters([])
        setView('library')
        setError('Truyện không còn trên máy chủ. Thư viện vừa được làm mới.')
        refreshLibrary()
      }
    },
    [forget, refreshLibrary],
  )

  const selectChapter = useCallback(
    async (chapter: Chapter, novel?: Novel) => {
      const target = novel ?? selectedNovel
      if (!target) return
      if (chapterLoadingRef.current) return // chặn bấm dồn khi đang tải

      chapterLoadingRef.current = true
      setChapterLoading(true)
      setError('')
      try {
        const loaded = await fetchChapter(chapter.novel_id, chapter.id)
        setSelectedChapter(loaded)
        recordChapter(target.id, loaded)
        lastScrollRef.current = 0
        setView('reader')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          await resyncMissingChapter(target)
        } else {
          setError(err instanceof Error && err.message ? err.message : 'Không mở được chương.')
        }
      } finally {
        chapterLoadingRef.current = false
        setChapterLoading(false)
      }
    },
    [recordChapter, resyncMissingChapter, selectedNovel],
  )

  /** Tải danh sách chương và đối chiếu tiến độ đã lưu trên máy chủ.
   *  Trả về danh sách để hàm gọi dùng ngay, khỏi chờ state cập nhật. */
  const loadChapters = useCallback(
    async (novel: Novel): Promise<Chapter[]> => {
      setChaptersLoading(true)
      try {
        const list = await fetchNovelChapters(novel.id)
        setChapters(list)

        // Máy này chưa có dấu vết đọc nhưng máy chủ thì có: dựng lại bản ghi
        // để nút "đọc tiếp" hoạt động ngay ở thiết bị mới.
        if (!getRecord(novel.id)) {
          const remote = await fetchProgress(novel.id)
          const match = remote?.chapter_id
            ? list.find((chapter) => chapter.id === remote.chapter_id)
            : undefined
          if (match) recordChapter(novel.id, match)
        }
        return list
      } catch {
        setError('Không tải được danh sách chương.')
        setChapters([])
        return []
      } finally {
        setChaptersLoading(false)
      }
    },
    [getRecord, recordChapter],
  )

  const openNovel = useCallback(
    async (novel: Novel) => {
      setSelectedNovel(novel)
      setSelectedChapter(null)
      setChapters([])
      setView('novel')
      await loadChapters(novel)
    },
    [loadChapters],
  )

  const continueNovel = useCallback(
    async (novel: Novel) => {
      setSelectedNovel(novel)
      setView('novel')
      setChapters([])
      const list = await loadChapters(novel)
      if (!list.length) return

      const record = getRecord(novel.id)
      const target = (record && list.find((chapter) => chapter.id === record.chapterId)) ?? list[0]
      await selectChapter(target, novel)
    },
    [getRecord, loadChapters, selectChapter],
  )

  const currentIndex = useMemo(() => {
    if (!selectedChapter) return -1
    return chapters.findIndex((item) => item.id === selectedChapter.id)
  }, [chapters, selectedChapter])

  const canGoPrevious = currentIndex > 0
  const canGoNext = currentIndex >= 0 && currentIndex < chapters.length - 1

  const chapterParagraphs = useMemo(
    () => (selectedChapter?.content ? splitChapterParagraphs(selectedChapter.content) : []),
    [selectedChapter],
  )

  const goPrevious = useCallback(() => {
    if (!canGoPrevious) return
    flushProgress()
    selectChapter(chapters[currentIndex - 1])
  }, [canGoPrevious, chapters, currentIndex, flushProgress, selectChapter])

  const goNext = useCallback(() => {
    if (!canGoNext) return
    flushProgress()
    selectChapter(chapters[currentIndex + 1])
  }, [canGoNext, chapters, currentIndex, flushProgress, selectChapter])

  useEffect(() => {
    if (view !== 'reader') return

    const handleKeydown = (event: KeyboardEvent) => {
      // Đừng cướp phím mũi tên khi người dùng đang gõ trong ô nhập.
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return

      if (event.key === 'ArrowLeft') goPrevious()
      if (event.key === 'ArrowRight') goNext()
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [view, goPrevious, goNext])

  const handleScrollPosition = useCallback(
    (position: number) => {
      lastScrollRef.current = position
      if (selectedNovel) recordScroll(selectedNovel.id, position)
    },
    [recordScroll, selectedNovel],
  )

  const leaveReader = useCallback(() => {
    flushProgress()
    setView('novel')
  }, [flushProgress])

  // ── Nhập truyện ────────────────────────────────────────────────

  const handleImport = useCallback(async () => {
    setBusy(true)
    setError('')
    setStatusMessage('Đang đọc metadata từ nguồn…')
    try {
      setMeta(await importNovel(url))
      setStatusMessage('Đã đọc xong metadata. Kiểm tra rồi lưu lại.')
    } catch (err) {
      setMeta(null)
      setStatusMessage('')
      // Hiện đúng lý do từ máy chủ (mất kết nối / nguồn chưa hỗ trợ / không đọc
      // được chương) thay vì luôn đổ cho "sai link".
      setError(err instanceof Error ? err.message : 'Nhập truyện thất bại. Kiểm tra lại đường dẫn.')
    } finally {
      setBusy(false)
    }
  }, [url])

  const handleTestImport = useCallback(async () => {
    setBusy(true)
    setError('')
    setStatusMessage('Đang tải dữ liệu mẫu…')
    try {
      setMeta(await testImport())
      setStatusMessage('Đã tải dữ liệu mẫu.')
    } catch {
      setStatusMessage('')
      setError('Không tải được dữ liệu mẫu.')
    } finally {
      setBusy(false)
    }
  }, [])

  const handleSaveNovel = useCallback(async () => {
    if (!meta) return
    setBusy(true)
    setError('')
    setStatusMessage('Đang lưu truyện…')
    try {
      const novel = await saveNovel(meta)
      setMeta(null)
      setUrl('')
      setStatusMessage('Đã lưu. Các chương đang được tải về trong nền.')
      await downloadNovel(novel.id)
      await Promise.all([refreshLibrary(), loadStats()])
      await openNovel(novel)
    } catch (err) {
      setStatusMessage('')
      setError(err instanceof Error && err.message ? err.message : 'Lưu truyện thất bại.')
    } finally {
      setBusy(false)
    }
  }, [loadStats, meta, openNovel, refreshLibrary])

  const handleDeleteNovel = useCallback(
    async (novel: Novel) => {
      try {
        setError('')
        await deleteNovel(novel.id)
        forget(novel.id)
        if (selectedNovel?.id === novel.id) {
          setSelectedNovel(null)
          setChapters([])
          setSelectedChapter(null)
          setView('library')
        }
        await Promise.all([refreshLibrary(), loadStats()])
        setStatusMessage(`Đã xóa “${novel.title}”.`)
      } catch {
        setError('Không xóa được truyện.')
      }
    },
    [forget, loadStats, refreshLibrary, selectedNovel],
  )

  // ── Dựng giao diện ─────────────────────────────────────────────

  // Truyện nổi bật ở đầu trang: ưu tiên truyện đang đọc dở.
  const featured = useMemo(() => {
    if (!novels.length) return null
    const recent = mostRecent && novels.find((novel) => novel.id === mostRecent.novelId)
    return recent ?? novels[0]
  }, [mostRecent, novels])

  const notice = error
    ? { message: error, tone: 'error' as const }
    : statusMessage
      ? { message: statusMessage, tone: 'info' as const }
      : null

  const dismissNotice = useCallback(() => {
    setError('')
    setStatusMessage('')
  }, [])

  if (view === 'reader' && selectedChapter) {
    const record = selectedNovel ? getRecord(selectedNovel.id) : undefined
    return (
      <>
        <ChapterReader
          novel={selectedNovel}
          chapter={selectedChapter}
          paragraphs={chapterParagraphs}
          settings={readerSettings}
          breakpoint={readerBreakpoint}
          canGoPrevious={canGoPrevious}
          canGoNext={canGoNext}
          isLoading={chapterLoading}
          chapterIndex={currentIndex}
          chapterTotal={chapters.length}
          restoreScroll={record?.chapterId === selectedChapter.id ? record.scroll : 0}
          onBack={leaveReader}
          onPrevious={goPrevious}
          onNext={goNext}
          onSaveProgress={(position) => {
            lastScrollRef.current = position
            flushProgress()
            setStatusMessage('Đã lưu vị trí đọc lên máy chủ.')
          }}
          onScrollPosition={handleScrollPosition}
          onFontFamilyChange={setFontFamily}
          onThemeChange={setTheme}
          onFontSizeChange={adjustFontSize}
          onWidthPresetChange={setWidthPreset}
          onLineHeightChange={adjustLineHeight}
          onResetSettings={resetSettings}
        />
        {/* Màu lấy theo giao diện đọc, không theo chế độ chung của trang */}
        <Clock
          background={READER_THEMES[readerSettings.theme].background}
          color={READER_THEMES[readerSettings.theme].color}
        />
        {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={dismissNotice} />}
      </>
    )
  }

  const navView: NavView = view === 'import' ? 'import' : view === 'stats' ? 'stats' : 'library'

  return (
    <div
      className={`flex min-h-screen flex-col bg-base ${
        greetedThisSession.current && !greeting ? 'after-egg' : ''
      }`}
    >
      {greeting && <EggWelcome onDone={() => setGreeting(false)} />}

      <Header
        view={navView}
        mode={mode}
        onNavigate={(next) => setView(next)}
        onToggleMode={toggleMode}
        onHome={() => {
          setSelectedNovel(null)
          setView('library')
        }}
      />

      <main className="flex-1">
        {view === 'import' && (
          <ImportPanel
            url={url}
            meta={meta}
            busy={busy}
            onUrlChange={setUrl}
            onImport={handleImport}
            onTestImport={handleTestImport}
            onSave={handleSaveNovel}
          />
        )}

        {view === 'stats' && <StatsView />}

        {view === 'novel' && selectedNovel && (
          <NovelDetail
            novel={selectedNovel}
            chapters={chapters}
            record={getRecord(selectedNovel.id)}
            loading={chaptersLoading}
            onBack={() => {
              setSelectedNovel(null)
              setView('library')
            }}
            onRead={(chapter) => selectChapter(chapter)}
            onContinue={() => continueNovel(selectedNovel)}
          />
        )}

        {view === 'library' && (
          <>
            <Welcome />
            {featured && (
              <Hero
                novel={featured}
                record={mostRecent && mostRecent.novelId === featured.id ? mostRecent : null}
                onContinue={() => continueNovel(featured)}
                onOpenNovel={() => openNovel(featured)}
              />
            )}
            <LibraryIndex
              novels={novels}
              history={history}
              search={search}
              loading={novelsLoading}
              totalChapters={stats.total_chapters}
              onSearchChange={setSearch}
              onOpen={openNovel}
              onDelete={handleDeleteNovel}
              onImport={() => setView('import')}
            />
            <PersonalNote />
          </>
        )}
      </main>

      <Footer totalNovels={stats.total_novels} totalChapters={stats.total_chapters} />

      {/* Ẩn trong lúc màn chào còn hiện, để cảnh mở đầu chỉ có mỗi quả trứng */}
      {!greeting && <Clock />}

      {notice && <Toast message={notice.message} tone={notice.tone} onDismiss={dismissNotice} />}
    </div>
  )
}

export default App
