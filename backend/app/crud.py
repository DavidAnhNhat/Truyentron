from datetime import datetime
from typing import List, Optional

from sqlalchemy.orm import Session, load_only

from . import models, schemas

def get_novel_by_source(db: Session, source_url: str) -> Optional[models.Novel]:
    return db.query(models.Novel).filter(models.Novel.source_url == source_url).first()

def get_novel(db: Session, novel_id: int) -> Optional[models.Novel]:
    return db.query(models.Novel).filter(models.Novel.id == novel_id).first()

def list_novels(db: Session, search: Optional[str] = None) -> List[models.Novel]:
    query = db.query(models.Novel)
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            models.Novel.title.ilike(search_term)
            | models.Novel.author.ilike(search_term)
            | models.Novel.genres.ilike(search_term)
        )
    return query.order_by(models.Novel.updated_at.desc()).all()

def create_novel(db: Session, novel: schemas.NovelCreate) -> models.Novel:
    db_novel = models.Novel(
        title=novel.title,
        cover_url=str(novel.cover_url) if novel.cover_url else None,
        author=novel.author,
        genres=novel.genres,
        description=novel.description,
        source_url=str(novel.source_url),
        status=novel.status,
        updated_at=datetime.utcnow(),
    )
    db.add(db_novel)
    db.commit()
    db.refresh(db_novel)
    return db_novel

def create_chapter(db: Session, chapter: schemas.ChapterCreate) -> models.Chapter:
    db_chapter = models.Chapter(
        novel_id=chapter.novel_id,
        title=chapter.title,
        url=str(chapter.url),
        number=chapter.number,
        content=chapter.content,
        downloaded_at=datetime.utcnow(),
    )
    db.add(db_chapter)
    db.commit()
    db.refresh(db_chapter)
    return db_chapter

def get_chapter(db: Session, chapter_id: int) -> Optional[models.Chapter]:
    return db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()

def get_chapters_for_novel(db: Session, novel_id: int) -> List[models.Chapter]:
    # load_only: không kéo cột content (rất nặng) khi chỉ cần danh sách chương
    return (
        db.query(models.Chapter)
        .options(
            load_only(
                models.Chapter.id,
                models.Chapter.novel_id,
                models.Chapter.title,
                models.Chapter.url,
                models.Chapter.number,
            )
        )
        .filter(models.Chapter.novel_id == novel_id)
        .order_by(models.Chapter.number)
        .all()
    )

def count_chapters(db: Session, novel_id: int) -> int:
    return db.query(models.Chapter).filter(models.Chapter.novel_id == novel_id).count()

def get_existing_chapter_numbers(db: Session, novel_id: int) -> set:
    """Tập số chương đã có trong DB -> dùng để bỏ qua/resume khi tải lại."""
    rows = db.query(models.Chapter.number).filter(models.Chapter.novel_id == novel_id).all()
    return {number for (number,) in rows}

def get_latest_chapter_number(db: Session, novel_id: int) -> int:
    latest = (
        db.query(models.Chapter)
        .filter(models.Chapter.novel_id == novel_id)
        .order_by(models.Chapter.number.desc())
        .first()
    )
    return latest.number if latest else 0

def upsert_progress(db: Session, novel_id: int, chapter_id: int, position: int) -> models.ReadingProgress:
    progress = db.query(models.ReadingProgress).filter(models.ReadingProgress.novel_id == novel_id).first()
    if progress:
        progress.chapter_id = chapter_id
        progress.position = position
        progress.updated_at = datetime.utcnow()
    else:
        progress = models.ReadingProgress(
            novel_id=novel_id,
            chapter_id=chapter_id,
            position=position,
            updated_at=datetime.utcnow(),
        )
        db.add(progress)
    db.commit()
    db.refresh(progress)
    return progress

def get_progress(db: Session, novel_id: int) -> Optional[models.ReadingProgress]:
    return db.query(models.ReadingProgress).filter(models.ReadingProgress.novel_id == novel_id).first()

def create_favorite(db: Session, novel_id: int) -> models.Favorite:
    favorite = db.query(models.Favorite).filter(models.Favorite.novel_id == novel_id).first()
    if favorite:
        return favorite
    favorite = models.Favorite(novel_id=novel_id)
    db.add(favorite)
    db.commit()
    db.refresh(favorite)
    return favorite

def create_bookmark(db: Session, bookmark: schemas.BookmarkCreate) -> models.Bookmark:
    db_bookmark = models.Bookmark(
        novel_id=bookmark.novel_id,
        chapter_id=bookmark.chapter_id,
        quote=bookmark.quote,
        location=bookmark.location,
    )
    db.add(db_bookmark)
    db.commit()
    db.refresh(db_bookmark)
    return db_bookmark

def create_note(db: Session, note: schemas.NoteCreate) -> models.Note:
    db_note = models.Note(
        novel_id=note.novel_id,
        chapter_id=note.chapter_id,
        text=note.text,
        location=note.location,
    )
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note

def create_update_log(db: Session, novel_id: int, chapters_added: int) -> models.UpdateLog:
    log = models.UpdateLog(novel_id=novel_id, chapters_added=chapters_added)
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def upsert_reading_session(db: Session, session: schemas.ReadingSessionCreate) -> models.ReadingSession:
    """Ghi/cập nhật một phiên đọc theo client_id.

    Một phiên được chốt điểm nhiều lần (lúc ẩn tab, lúc rời chương) nên phải là
    upsert: cùng client_id thì ghi đè giá trị mới nhất thay vì tạo bản ghi mới,
    nếu không mỗi phiên sẽ bị đếm thành nhiều lượt."""
    existing = (
        db.query(models.ReadingSession)
        .filter(models.ReadingSession.client_id == session.client_id)
        .first()
    )
    if existing:
        existing.novel_id = session.novel_id
        existing.novel_title = session.novel_title
        existing.chapter_id = session.chapter_id
        existing.chapter_number = session.chapter_number
        existing.words = session.words
        existing.active_ms = session.active_ms
        existing.started_at_ms = session.started_at_ms
        row = existing
    else:
        row = models.ReadingSession(
            client_id=session.client_id,
            novel_id=session.novel_id,
            novel_title=session.novel_title,
            chapter_id=session.chapter_id,
            chapter_number=session.chapter_number,
            words=session.words,
            active_ms=session.active_ms,
            started_at_ms=session.started_at_ms,
        )
        db.add(row)
    db.commit()
    db.refresh(row)
    return row

def save_reading_sessions(db: Session, sessions: List[schemas.ReadingSessionCreate]) -> int:
    for session in sessions:
        upsert_reading_session(db, session)
    return len(sessions)

def list_reading_sessions(db: Session, since_ms: Optional[int] = None) -> List[models.ReadingSession]:
    query = db.query(models.ReadingSession)
    if since_ms is not None:
        query = query.filter(models.ReadingSession.started_at_ms >= since_ms)
    return query.order_by(models.ReadingSession.started_at_ms).all()

def delete_novel(db: Session, novel_id: int) -> bool:
    novel = get_novel(db, novel_id)
    if not novel:
        return False
    db.query(models.Bookmark).filter(models.Bookmark.novel_id == novel_id).delete()
    db.query(models.Note).filter(models.Note.novel_id == novel_id).delete()
    db.query(models.ReadingProgress).filter(models.ReadingProgress.novel_id == novel_id).delete()
    db.query(models.Favorite).filter(models.Favorite.novel_id == novel_id).delete()
    db.query(models.UpdateLog).filter(models.UpdateLog.novel_id == novel_id).delete()
    # Lịch sử đọc CỐ Ý giữ lại (chỉ gỡ liên kết truyện): số giờ đã đọc là của
    # người đọc, không nên bốc hơi vì dọn thư viện. novel_title đã chụp sẵn tên.
    db.query(models.ReadingSession).filter(models.ReadingSession.novel_id == novel_id).update(
        {models.ReadingSession.novel_id: None}
    )
    db.delete(novel)
    db.commit()
    return True

def get_stats(db: Session) -> dict:
    total_novels = db.query(models.Novel).count()
    total_chapters = db.query(models.Chapter).count()
    total_favorites = db.query(models.Favorite).count()
    return {
        "total_novels": total_novels,
        "total_chapters": total_chapters,
        "favorite_count": total_favorites,
    }
