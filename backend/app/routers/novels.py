from typing import List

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

@router.get("/", response_model=List[schemas.NovelRead])
def list_novels(search: str = None, db: Session = Depends(get_db)):
    novels = crud.list_novels(db, search)
    result = []
    for novel in novels:
        result.append(
            schemas.NovelRead(
                id=novel.id,
                title=novel.title,
                cover_url=novel.cover_url,
                author=novel.author,
                genres=novel.genres,
                description=novel.description,
                source_url=novel.source_url,
                status=novel.status,
                created_at=novel.created_at,
                updated_at=novel.updated_at,
                chapter_count=crud.count_chapters(db, novel.id),
            )
        )
    return result

@router.get("/{novel_id}", response_model=schemas.NovelRead)
def read_novel(novel_id: int, db: Session = Depends(get_db)):
    novel = crud.get_novel(db, novel_id)
    if not novel:
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    return schemas.NovelRead(
        id=novel.id,
        title=novel.title,
        cover_url=novel.cover_url,
        author=novel.author,
        genres=novel.genres,
        description=novel.description,
        source_url=novel.source_url,
        status=novel.status,
        created_at=novel.created_at,
        updated_at=novel.updated_at,
        chapter_count=crud.count_chapters(db, novel.id),
    )

@router.post("/", response_model=schemas.NovelRead)
def create_novel(metadata: schemas.NovelCreate, db: Session = Depends(get_db)):
    try:
        existing = crud.get_novel_by_source(db, str(metadata.source_url))
        if existing:
            raise HTTPException(status_code=400, detail="Truyện đã tồn tại")
        return crud.create_novel(db, metadata)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Lỗi: {str(e)[:200]}")

@router.get("/{novel_id}/chapters", response_model=List[schemas.ChapterListItem])
def get_novel_chapters(novel_id: int, db: Session = Depends(get_db)):
    novel = crud.get_novel(db, novel_id)
    if not novel:
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    return crud.get_chapters_for_novel(db, novel_id)

@router.get("/{novel_id}/chapters/{chapter_id}", response_model=schemas.ChapterRead)
def get_chapter(novel_id: int, chapter_id: int, db: Session = Depends(get_db)):
    chapter = crud.get_chapter(db, chapter_id)
    if not chapter or chapter.novel_id != novel_id:
        raise HTTPException(status_code=404, detail="Chương không tồn tại")
    return chapter

@router.delete("/{novel_id}")
def delete_novel(novel_id: int, db: Session = Depends(get_db)):
    if not crud.delete_novel(db, novel_id):
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    return {"message": "Đã xóa truyện"}
