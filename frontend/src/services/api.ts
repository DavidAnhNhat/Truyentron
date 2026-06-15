import { Chapter, Novel, NovelMeta } from '../types'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers ?? {})
  if (options.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || 'API request failed')
  }
  return response.json()
}

export async function importNovel(url: string): Promise<NovelMeta> {
  return request<NovelMeta>('/import/', {
    method: 'POST',
    body: JSON.stringify({ url }),
  })
}

export async function fetchNovels(search?: string): Promise<Novel[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return request<Novel[]>(`/novels${query}`)
}

export async function deleteNovel(novelId: number) {
  return request(`/novels/${novelId}/`, { method: 'DELETE' })
}

export async function fetchNovelChapters(novelId: number): Promise<Chapter[]> {
  return request<Chapter[]>(`/novels/${novelId}/chapters/`)
}

export async function fetchChapter(novelId: number, chapterId: number): Promise<Chapter> {
  return request<Chapter>(`/novels/${novelId}/chapters/${chapterId}/`)
}

export async function saveProgress(novelId: number, chapterId: number, position: number) {
  return request('/progress/', {
    method: 'POST',
    body: JSON.stringify({ novel_id: novelId, chapter_id: chapterId, position }),
  })
}

export interface LibraryStats {
  total_novels: number
  total_chapters: number
  favorite_count: number
}

export async function fetchStats(): Promise<LibraryStats> {
  return request<LibraryStats>('/stats')
}

export async function downloadNovel(novelId: number) {
  return request(`/novels/${novelId}/download/`, { method: 'POST' })
}

export async function saveNovel(metadata: NovelMeta) {
  const payload = {
    title: metadata.title,
    author: metadata.author,
    source_url: metadata.source_url,
    cover_url: metadata.cover_url,
    genres: metadata.genres,
    description: metadata.description,
    status: metadata.status,
  };
  return request<Novel>('/novels/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function testImport() {
  return request<NovelMeta>('/import/test/', { method: 'POST' })
}
