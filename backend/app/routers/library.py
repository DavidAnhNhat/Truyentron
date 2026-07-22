from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import SessionLocal

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/progress")
def save_progress(update: schemas.ProgressUpdate, db: Session = Depends(get_db)):
    novel = crud.get_novel(db, update.novel_id)
    if not novel:
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    progress = crud.upsert_progress(db, update.novel_id, update.chapter_id, update.position)
    return {"updated_at": progress.updated_at, "position": progress.position}

@router.get("/progress/{novel_id}")
def read_progress(novel_id: int, db: Session = Depends(get_db)):
    progress = crud.get_progress(db, novel_id)
    if not progress:
        raise HTTPException(status_code=404, detail="Không tìm thấy tiến độ")
    return {
        "novel_id": progress.novel_id,
        "chapter_id": progress.chapter_id,
        "position": progress.position,
        "updated_at": progress.updated_at,
    }

@router.post("/favorites")
def add_favorite(novel_id: int, db: Session = Depends(get_db)):
    novel = crud.get_novel(db, novel_id)
    if not novel:
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    favorite = crud.create_favorite(db, novel_id)
    return {"novel_id": favorite.novel_id, "added_at": favorite.added_at}

@router.post("/bookmarks")
def add_bookmark(bookmark: schemas.BookmarkCreate, db: Session = Depends(get_db)):
    return crud.create_bookmark(db, bookmark)

@router.post("/notes")
def add_note(note: schemas.NoteCreate, db: Session = Depends(get_db)):
    return crud.create_note(db, note)

@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    return crud.get_stats(db)

@router.post("/reading-sessions")
def save_reading_sessions(batch: schemas.ReadingSessionBatch, db: Session = Depends(get_db)):
    """Nhận các phiên đọc từ trình duyệt để sao lưu/đồng bộ giữa các thiết bị.
    Upsert theo client_id nên đẩy lại bao nhiêu lần cũng không nhân đôi."""
    saved = crud.save_reading_sessions(db, batch.sessions)
    return {"saved": saved}

@router.get("/reading-sessions", response_model=List[schemas.ReadingSessionRead])
def read_reading_sessions(since_ms: Optional[int] = None, db: Session = Depends(get_db)):
    return crud.list_reading_sessions(db, since_ms)
