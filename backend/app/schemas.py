from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, HttpUrl

class ChapterMeta(BaseModel):
    title: str
    url: str
    number: int

class NovelMeta(BaseModel):
    title: str
    cover_url: Optional[HttpUrl]
    author: Optional[str]
    genres: Optional[str]
    description: Optional[str]
    source_url: HttpUrl
    status: Optional[str]
    chapters: List[ChapterMeta] = []

class NovelCreate(BaseModel):
    source_url: HttpUrl
    title: str
    cover_url: Optional[HttpUrl] = None
    author: Optional[str] = None
    genres: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class ChapterCreate(BaseModel):
    novel_id: int
    title: str
    url: HttpUrl
    number: int
    content: Optional[str] = None

class ChapterRead(BaseModel):
    id: int
    novel_id: int
    title: str
    url: str
    number: int
    content: Optional[str]

    class Config:
        orm_mode = True

class ChapterListItem(BaseModel):
    """Chương trong danh sách: KHÔNG kèm content để payload nhẹ (content tải riêng khi đọc)."""
    id: int
    novel_id: int
    title: str
    url: str
    number: int

    class Config:
        from_attributes = True

class NovelRead(BaseModel):
    id: int
    title: str
    cover_url: Optional[str]
    author: Optional[str]
    genres: Optional[str]
    description: Optional[str]
    source_url: str
    status: Optional[str]
    created_at: datetime
    updated_at: datetime
    chapter_count: int

    class Config:
        from_attributes = True

class ProgressUpdate(BaseModel):
    novel_id: int
    chapter_id: int
    position: int

class BookmarkCreate(BaseModel):
    novel_id: int
    chapter_id: Optional[int]
    quote: Optional[str]
    location: Optional[str]

class NoteCreate(BaseModel):
    novel_id: int
    chapter_id: Optional[int]
    text: str
    location: Optional[str]

class UpdateLogRead(BaseModel):
    id: int
    novel_id: int
    chapters_added: int
    checked_at: datetime

    class Config:
        orm_mode = True

class ReadingSessionCreate(BaseModel):
    client_id: str
    novel_id: Optional[int] = None
    novel_title: Optional[str] = None
    chapter_id: Optional[int] = None
    chapter_number: Optional[int] = None
    words: int = 0
    active_ms: int = 0
    started_at_ms: int

class ReadingSessionBatch(BaseModel):
    """Trình duyệt gom nhiều phiên chưa đồng bộ rồi đẩy một lượt."""
    sessions: List[ReadingSessionCreate] = []

class ReadingSessionRead(BaseModel):
    client_id: str
    novel_id: Optional[int]
    novel_title: Optional[str]
    chapter_id: Optional[int]
    chapter_number: Optional[int]
    words: int
    active_ms: int
    started_at_ms: int

    class Config:
        from_attributes = True
