import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ChapterReader } from './components/ChapterReader'
import { useReaderSettings } from './hooks/useReaderSettings'
import { splitChapterParagraphs } from './utils/chapterContent'
import {
  fetchChapter,
  fetchNovels,
  fetchNovelChapters,
  fetchStats,
  importNovel,
  saveProgress,
  downloadNovel,
  saveNovel,
  testImport,
  deleteNovel,
} from './services/api'
import { Chapter, Novel, NovelMeta } from './types'
import { READER_THEMES } from './types/reader'
import { BackgroundGlow } from './components/ui/background-glow'

const TABS = ['Thư viện', 'Nhập truyện', 'Đọc truyện'] as const

type TabKey = (typeof TABS)[number]

function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('Thư viện')
  const [search, setSearch] = useState('')
  const [novels, setNovels] = useState<Novel[]>([])
  const [selectedNovel, setSelectedNovel] = useState<Novel | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null)
  const [meta, setMeta] = useState<NovelMeta | null>(null)
  const [url, setUrl] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [stats, setStats] = useState({ total_novels: 0, total_chapters: 0, favorite_count: 0 })
  const {
    settings: readerSettings,
    breakpoint: readerBreakpoint,
    adjustFontSize,
    adjustLineHeight,
    setTheme,
    setFontFamily,
    setWidthPreset,
    resetSettings,
  } = useReaderSettings()

  useEffect(() => {
    loadNovels()
    loadStats()
  }, [])

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        goPrevious()
      }
      if (event.key === 'ArrowRight') {
        goNext()
      }
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [chapters, selectedChapter])

  async function loadNovels() {
    try {
      const list = await fetchNovels(search)
      setNovels(list)
    } catch (err) {
      setError('Không tải được thư viện')
    }
  }

  async function loadStats() {
    try {
      const data = await fetchStats()
      setStats(data)
    } catch {
      setStats({ total_novels: 0, total_chapters: 0, favorite_count: 0 })
    }
  }

  async function handleSearch() {
    await loadNovels()
  }

  async function handleImport() {
    try {
      setError('')
      setStatusMessage('Đang đọc metadata...')
      const novelMeta = await importNovel(url)
      setMeta(novelMeta)
      setStatusMessage('Đã tìm thấy truyện. Bạn có thể lưu hoặc kiểm tra lại.')
      setActiveTab('Nhập truyện')
    } catch (err) {
      setError('Nhập truyện thất bại. Kiểm tra URL và thử lại.')
      setStatusMessage('')
    }
  }

  async function handleTestImport() {
    try {
      setError('')
      setStatusMessage('Đang tải dữ liệu test...')
      const novelMeta = await testImport()
      setMeta(novelMeta)
      setStatusMessage('Đã tải dữ liệu test. Bạn có thể lưu để kiểm tra.')
      setActiveTab('Nhập truyện')
    } catch (err) {
      setError('Lỗi khi tải dữ liệu test.')
      setStatusMessage('')
    }
  }

  async function saveNovelAction() {
    if (!meta) {
      return
    }
    try {
      setStatusMessage('Đang lưu truyện...')
      const novel = await saveNovel(meta)
      setSelectedNovel(novel)
      setActiveTab('Đọc truyện')
      setStatusMessage('Đã lưu, bắt đầu tải chương trong nền.')
      await downloadNovel(novel.id)
      await loadNovels()
    } catch (err) {
      setStatusMessage('')
      if (err instanceof Error) {
        setError(err.message || 'Lưu truyện thất bại. Truyện có thể đã tồn tại.')
      } else {
        setError('Lưu truyện thất bại. Truyện có thể đã tồn tại.')
      }
    }
  }

  async function handleDeleteNovel(novel: Novel, event: MouseEvent) {
    event.stopPropagation()
    if (!window.confirm(`Bạn có chắc muốn xóa "${novel.title}"? Hành động này không thể hoàn tác.`)) {
      return
    }
    try {
      setError('')
      await deleteNovel(novel.id)
      if (selectedNovel?.id === novel.id) {
        setSelectedNovel(null)
        setChapters([])
        setSelectedChapter(null)
      }
      await loadNovels()
      await loadStats()
      setStatusMessage(`Đã xóa "${novel.title}".`)
    } catch {
      setError('Không xóa được truyện.')
      setStatusMessage('')
    }
  }

  async function openNovel(novel: Novel) {
    setSelectedNovel(novel)
    setActiveTab('Đọc truyện')
    setStatusMessage('Đang tải danh sách chương...')
    try {
      const list = await fetchNovelChapters(novel.id)
      setChapters(list)
      setSelectedChapter(list[0] ?? null)
      setStatusMessage('Sẵn sàng đọc.')
    } catch {
      setError('Không tải chương được.')
      setStatusMessage('')
    }
  }

  async function selectChapter(chapter: Chapter) {
    setStatusMessage('Đang tải nội dung chương...')
    try {
      const loaded = await fetchChapter(chapter.novel_id, chapter.id)
      setSelectedChapter(loaded)
      setStatusMessage('Đã tải chương.')
    } catch {
      setError('Không mở được chương.')
      setStatusMessage('')
    }
  }

  async function handleProgress(position: number) {
    if (!selectedNovel || !selectedChapter) return
    await saveProgress(selectedNovel.id, selectedChapter.id, position)
  }

  const currentIndex = useMemo(() => {
    if (!selectedChapter || !chapters) return -1
    return chapters.findIndex((item) => item.id === selectedChapter.id)
  }, [chapters, selectedChapter])

  const canGoPrevious = currentIndex > 0
  const canGoNext = currentIndex >= 0 && currentIndex < chapters.length - 1

  const chapterParagraphs = useMemo(() => {
    if (!selectedChapter?.content) return []
    return splitChapterParagraphs(selectedChapter.content)
  }, [selectedChapter])

  function goPrevious() {
    if (canGoPrevious) selectChapter(chapters[currentIndex - 1])
  }

  function goNext() {
    if (canGoNext) selectChapter(chapters[currentIndex + 1])
  }

  const isReading = activeTab === 'Đọc truyện' && Boolean(selectedChapter)
  const readerTheme = READER_THEMES[readerSettings.theme]

  return (
    <div
      className="relative min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      style={isReading ? { backgroundColor: readerTheme.background } : undefined}
    >
      {!isReading && <BackgroundGlow />}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6">
        <header className="mb-8 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Thư Viện Truyện Cá Nhân</h1>
              <p className="mt-1 text-slate-600 dark:text-slate-300">Đọc truyện sạch, không quảng cáo, tối giản.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${activeTab === tab ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl bg-slate-50 p-4 shadow-sm dark:bg-slate-800">
              <div className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Truyện đã lưu</div>
              <div className="mt-2 text-3xl font-bold">{stats.total_novels}</div>
            </div>
            <div className="rounded-3xl bg-slate-50 p-4 shadow-sm dark:bg-slate-800">
              <div className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Tổng chương</div>
              <div className="mt-2 text-3xl font-bold">{stats.total_chapters}</div>
            </div>
            <div className="rounded-3xl bg-slate-50 p-4 shadow-sm dark:bg-slate-800">
              <div className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Yêu thích</div>
              <div className="mt-2 text-3xl font-bold">{stats.favorite_count}</div>
            </div>
          </div>
        </header>

        {error && <div className="mb-6 rounded-3xl border border-red-300 bg-red-50 p-4 text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200">{error}</div>}
        {statusMessage && <div className="mb-6 rounded-3xl border border-slate-300 bg-slate-50 p-4 text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200">{statusMessage}</div>}

        {activeTab === 'Thư viện' && (
          <section className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Thư viện</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Tìm truyện theo tên, tác giả, thể loại.</p>
                </div>
                <div className="flex gap-2">
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tìm kiếm..."
                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm shadow-sm outline-none focus:border-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button onClick={handleSearch} className="rounded-2xl bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700">
                    Tìm
                  </button>
                </div>
              </div>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {novels.map((novel) => (
                <div
                  key={novel.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openNovel(novel)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      openNovel(novel)
                    }
                  }}
                  className="cursor-pointer rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-24 w-20 overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-800">
                      {novel.cover_url ? <img src={novel.cover_url} alt={novel.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">Không có ảnh</div>}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-semibold">{novel.title}</h3>
                        <button
                          type="button"
                          onClick={(event) => handleDeleteNovel(novel, event)}
                          className="shrink-0 rounded-xl border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50"
                        >
                          Xóa
                        </button>
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{novel.author || 'Tác giả không rõ'}</p>
                      <p className="mt-3 max-h-16 overflow-hidden text-sm leading-6 text-slate-600 dark:text-slate-300">{novel.description}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                    <span>{novel.genres || 'Không rõ thể loại'}</span>
                    <span>{novel.chapter_count} chương</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'Nhập truyện' && (
          <section className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <h2 className="text-xl font-semibold">Nhập truyện bằng URL</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Dán link truyện từ website được hỗ trợ và hệ thống sẽ tự động lấy metadata.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto_auto]">
                <input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://ten-trang-truyen.com/truyen/abc"
                  className="w-full rounded-3xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button onClick={handleImport} className="rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
                  Nhập truyện
                </button>
                <button onClick={handleTestImport} className="rounded-3xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500">
                  Test dữ liệu
                </button>
              </div>
            </div>
            {meta && (
              <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">{meta.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{meta.author || 'Không rõ tác giả'}</p>
                  </div>
                  <button onClick={saveNovelAction} className="rounded-3xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500">
                    Lưu truyện và tải chương
                  </button>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-[160px_1fr]">
                  <div className="h-40 w-full overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-800">
                    {meta.cover_url ? <img src={meta.cover_url} alt={meta.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-500 dark:text-slate-400">Không có ảnh bìa</div>}
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{meta.genres}</p>
                    <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-300">{meta.description}</p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'Đọc truyện' && (
          <section className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{selectedNovel?.title || 'Chưa chọn truyện'}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {selectedNovel?.author || 'Tác giả không rõ'} · {chapters.length} chương · Phím ← → để chuyển chương
                  </p>
                </div>
              </div>
            </div>

            <details className="group rounded-3xl bg-white shadow-sm dark:bg-slate-900">
              <summary className="cursor-pointer list-none rounded-3xl p-6 marker:content-none">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Danh sách chương</h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {selectedChapter ? `Đang đọc: ${selectedChapter.title}` : 'Chọn chương để đọc'}
                    </p>
                  </div>
                  <span className="text-sm text-slate-400 transition group-open:rotate-180">▼</span>
                </div>
              </summary>
              <div className="border-t border-slate-200 px-6 pb-6 dark:border-slate-800">
                <div className="mb-4 flex flex-wrap gap-2 pt-4">
                  {chapters.slice(0, 20).map((chapter) => (
                    <button
                      key={chapter.id}
                      onClick={() => selectChapter(chapter)}
                      className={`rounded-full px-4 py-2 text-sm transition ${
                        selectedChapter?.id === chapter.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100'
                      }`}
                    >
                      {chapter.number}
                    </button>
                  ))}
                </div>
                <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  {chapters.map((chapter) => (
                    <button
                      key={chapter.id}
                      onClick={() => selectChapter(chapter)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left text-sm transition ${
                        selectedChapter?.id === chapter.id
                          ? 'border-slate-900 bg-slate-100 dark:border-slate-100 dark:bg-slate-800'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-medium">{chapter.title}</span>
                        <span className="text-slate-500 dark:text-slate-400">#{chapter.number}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </details>

            {selectedChapter && (
              <div className="relative left-1/2 w-screen max-w-none -translate-x-1/2 overflow-hidden shadow-sm">
                <ChapterReader
                  novel={selectedNovel}
                  chapter={selectedChapter}
                  paragraphs={chapterParagraphs}
                  settings={readerSettings}
                  breakpoint={readerBreakpoint}
                  canGoPrevious={canGoPrevious}
                  canGoNext={canGoNext}
                  onPrevious={goPrevious}
                  onNext={goNext}
                  onSaveProgress={handleProgress}
                  onFontFamilyChange={setFontFamily}
                  onThemeChange={setTheme}
                  onFontSizeChange={adjustFontSize}
                  onWidthPresetChange={setWidthPreset}
                  onLineHeightChange={adjustLineHeight}
                  onResetSettings={resetSettings}
                />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}

export default App
