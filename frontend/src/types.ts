export interface Chapter {
  id: number
  novel_id: number
  title: string
  url: string
  number: number
  content?: string
}

export interface Novel {
  id: number
  title: string
  cover_url?: string
  author?: string
  genres?: string
  description?: string
  source_url: string
  status?: string
  chapter_count: number
}

export interface NovelMeta {
  title: string
  cover_url?: string
  author?: string
  genres?: string
  description?: string
  source_url: string
  status?: string
  chapters: ChapterMeta[]
}

export interface ChapterMeta {
  title: string
  url: string
  number: number
}
