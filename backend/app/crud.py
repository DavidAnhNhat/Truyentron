from datetime import datetime
from typing import List, Optional

from sqlalchemy.orm import Session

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
    return db.query(models.Chapter).filter(models.Chapter.novel_id == novel_id).order_by(models.Chapter.number).all()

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

def delete_novel(db: Session, novel_id: int) -> bool:
    novel = get_novel(db, novel_id)
    if not novel:
        return False
    db.query(models.Bookmark).filter(models.Bookmark.novel_id == novel_id).delete()
    db.query(models.Note).filter(models.Note.novel_id == novel_id).delete()
    db.query(models.ReadingProgress).filter(models.ReadingProgress.novel_id == novel_id).delete()
    db.query(models.Favorite).filter(models.Favorite.novel_id == novel_id).delete()
    db.query(models.UpdateLog).filter(models.UpdateLog.novel_id == novel_id).delete()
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
