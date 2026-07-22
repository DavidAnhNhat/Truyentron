import asyncio
import time
from pathlib import Path

from fastapi import BackgroundTasks, Body, Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

import os

from . import crud, models, schemas
from .database import IS_SQLITE, Base, SessionLocal, active_backend, engine
from .routers import library, novels
from .services.update_service import start_update_worker
from .services.scraper_service import import_novel_metadata, download_chapter_content, select_scraper_for_url

Base.metadata.create_all(bind=engine)

# Render (và các host dùng đĩa tạm) xoá sạch filesystem mỗi lần instance khởi
# động lại. SQLite nằm trên đó nghĩa là truyện import sau lần deploy sẽ bốc hơi
# khi server ngủ dậy — đúng lỗi "đọc xong thoát ra là mất truyện". Đặt
# DATABASE_URL trỏ tới Postgres để dữ liệu tách khỏi đĩa tạm.
if IS_SQLITE and os.getenv("RENDER"):
    print(
        "[CẢNH BÁO] Đang chạy trên Render nhưng dùng SQLite trên đĩa tạm — dữ "
        "liệu sẽ MẤT mỗi lần server restart. Hãy đặt biến môi trường DATABASE_URL "
        "trỏ tới Postgres.",
        flush=True,
    )

app = FastAPI(title="Thư Viện Truyện Cá Nhân")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(start_update_worker())

app.include_router(novels.router, prefix="/api/novels", tags=["novels"])
app.include_router(library.router, prefix="/api", tags=["library"])

@app.get("/api/health")
def health():
    # 'database' để mở trình duyệt vào /api/health là biết ngay đang lưu ở đâu:
    # thấy 'postgresql' là dữ liệu đã an toàn qua các lần restart.
    return {"status": "ok", "message": "Backend is running", "database": active_backend()}

@app.post("/api/import/test")
def import_test():
    """Test endpoint với mock data"""
    from . import schemas
    return schemas.NovelMeta(
        title="Tôi Là Sự Sống Lại Của Thầy Thánh Cũ",
        author="Bình Cư",
        cover_url="https://image.truyen.gif.vn/covers/0/26/52/26520b26521f2d60aef6afa0b046e8e0_250x375.jpg",
        description="Một cuộc sống mới bắt đầu với những mốc son đầy thú vị",
        genres="Huyền huyễn, Xuyên không",
        source_url="https://truyenfull.vn/test",
        status="Hoàn thành",
        chapters=[
            schemas.ChapterMeta(title="Chương 1", url="https://test.com/ch1", number=1),
            schemas.ChapterMeta(title="Chương 2", url="https://test.com/ch2", number=2),
        ]
    )

@app.post("/api/import/", response_model=schemas.NovelMeta)
def import_novel(request: dict):
    url = request.get("url")
    if not url:
        raise HTTPException(status_code=400, detail="URL không được để trống")
    try:
        scraper = select_scraper_for_url(url)
        if not scraper:
            raise HTTPException(status_code=400, detail="Website chưa được hỗ trợ")
        metadata = import_novel_metadata(scraper, url)
        return metadata
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "Failed to establish a new connection" in error_msg or "Connection refused" in error_msg:
            raise HTTPException(status_code=503, detail=f"Không thể kết nối tới website: {error_msg[:100]}")
        elif "Timeout" in error_msg:
            raise HTTPException(status_code=504, detail="Hết thời chờ kết nối. Website có thể bị chậm.")
        else:
            raise HTTPException(status_code=500, detail=f"Lỗi: {error_msg[:200]}")

@app.post("/api/novels/{novel_id}/download")
def download_novel(novel_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    novel = crud.get_novel(db, novel_id)
    if not novel:
        raise HTTPException(status_code=404, detail="Truyện không tồn tại")
    background_tasks.add_task(download_novel_chapters, novel.id)
    return {"detail": "Bắt đầu tải chương trong nền"}

CHAPTER_DOWNLOAD_DELAY = 0.3  # giây nghỉ giữa các chương: lịch sự với nguồn, tránh bị rate-limit


def download_novel_chapters(novel_id: int):
    db = SessionLocal()
    try:
        novel = crud.get_novel(db, novel_id)
        if not novel:
            return
        scraper = select_scraper_for_url(novel.source_url)
        if not scraper:
            return
        metadata = import_novel_metadata(scraper, novel.source_url)
        # Bỏ qua các chương đã có (resume được, bù được cả chương thiếu ở giữa) thay vì
        # chỉ tải các chương > số lớn nhất.
        existing = crud.get_existing_chapter_numbers(db, novel_id)
        chapters_to_save = [c for c in metadata.chapters if c.number not in existing]
        saved = 0
        for chapter in chapters_to_save:
            try:
                content = download_chapter_content(scraper, chapter.url)
                crud.create_chapter(
                    db,
                    schemas.ChapterCreate(
                        novel_id=novel_id,
                        title=chapter.title,
                        url=chapter.url,
                        number=chapter.number,
                        content=content,
                    ),
                )
                saved += 1
            except Exception as exc:
                # Một chương lỗi (timeout/404/parse) KHÔNG được làm dừng cả truyện.
                # Lần download sau sẽ tự bù chương này vì nó vẫn chưa có trong DB.
                db.rollback()
                print(f"[download] novel={novel_id} chương {chapter.number} lỗi, bỏ qua: {exc}")
                continue
            time.sleep(CHAPTER_DOWNLOAD_DELAY)
        print(f"[download] novel={novel_id} hoàn tất: lưu {saved}/{len(chapters_to_save)} chương mới")
    finally:
        db.close()

# ── Phục vụ giao diện (SPA) ngay từ backend ────────────────────────────────
# Một server DUY NHẤT trả cả API (/api/...) lẫn trang web đã build ở
# frontend/dist. Nhờ vậy đường dẫn "/api" mà frontend gọi luôn cùng origin với
# trang -> hết cảnh "mở web lên nhưng không gọi được backend", vốn là nguyên
# nhân khiến nhập link báo lỗi dù link hoàn toàn đúng.
#
# Phần này phải đặt CUỐI FILE: route bắt-tất-cả bên dưới chỉ được khớp sau khi
# mọi route /api/... ở trên đã có cơ hội khớp trước.
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"

if FRONTEND_DIST.is_dir():
    if (FRONTEND_DIST / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        # /api/... đã được các route ở trên xử lý; ở đây chỉ còn yêu cầu cho trang.
        # Chặn rõ để một /api sai không vô tình trả về trang HTML.
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        # Mọi đường dẫn còn lại -> trả index.html để React tự định tuyến.
        return FileResponse(FRONTEND_DIST / "index.html")
else:
    @app.get("/", include_in_schema=False)
    def root():
        return {
            "message": "Backend đang chạy nhưng chưa thấy frontend/dist. "
            "Hãy chạy 'npm run build' trong thư mục frontend."
        }
