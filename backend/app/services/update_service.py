import asyncio
import re
import time
from datetime import datetime

from sqlalchemy.orm import Session

from .. import crud
from ..database import SessionLocal
from .scraper_service import select_scraper_for_url, import_novel_metadata, download_chapter_content

UPDATE_INTERVAL_SECONDS = 6 * 60 * 60
STARTUP_DELAY_SECONDS = 60     # hoãn quét lần đầu sau khi server khởi động
CHAPTER_DOWNLOAD_DELAY = 0.3   # giây nghỉ giữa các chương khi tự cập nhật


def _novel_slug(url: str) -> str:
    """Đoạn path đầu tiên của URL truyện, vd .../tiem-tap-hoa-am-duong/... """
    match = re.search(r"https?://[^/]+/([^/?#]+)", url or "")
    if not match:
        return ""
    slug = match.group(1)
    return "" if re.fullmatch(r"trang-\d+", slug) else slug


def _belongs_to(chapter_url: str, slug: str) -> bool:
    # Không xác định được slug thì cho qua: chốt chặn này chỉ để bắt trường hợp
    # rõ ràng là sai, không phải để chặn các nguồn có cấu trúc URL khác.
    if not slug:
        return True
    return f"/{slug}/" in (str(chapter_url) or "")


def sync_update_novel(novel_id: int):
    db: Session = SessionLocal()
    try:
        novel = crud.get_novel(db, novel_id)
        if not novel:
            return
        scraper = select_scraper_for_url(novel.source_url)
        if not scraper:
            return
        meta = import_novel_metadata(scraper, novel.source_url)
        # Truy vấn riêng số chương thay vì novel.chapters: tránh load toàn bộ content vào RAM
        existing = crud.get_existing_chapter_numbers(db, novel.id)
        candidates = [c for c in meta.chapters if c.number not in existing]

        # Chốt chặn cuối trước khi ghi: đường dẫn chương phải nằm trong đúng
        # truyện này. Vòng cập nhật nền chạy 6 tiếng một lần và không ai ngồi
        # nhìn, nên một lỗi ở scraper từng âm thầm đắp hơn 1.000 chương của
        # truyện khác vào đây. Rẻ hơn nhiều so với việc đi dọn lại sau.
        slug = _novel_slug(novel.source_url)
        new_chapters = [c for c in candidates if _belongs_to(c.url, slug)]
        if slug and len(new_chapters) != len(candidates):
            print(
                f"[update] novel={novel.id} bỏ qua {len(candidates) - len(new_chapters)} "
                f"chương không thuộc '{slug}'"
            )
        from ..schemas import ChapterCreate

        saved = 0
        for chapter in new_chapters:
            try:
                content = download_chapter_content(scraper, chapter.url)
                crud.create_chapter(
                    db,
                    ChapterCreate(
                        novel_id=novel.id,
                        title=chapter.title,
                        url=chapter.url,
                        number=chapter.number,
                        content=content,
                    ),
                )
                saved += 1
            except Exception as exc:
                # 1 chương lỗi không được làm dừng việc cập nhật; lần sau sẽ tự bù.
                db.rollback()
                print(f"[update] novel={novel.id} chương {chapter.number} lỗi, bỏ qua: {exc}")
                continue
            time.sleep(CHAPTER_DOWNLOAD_DELAY)
        if saved:
            crud.create_update_log(db, novel.id, saved)
    finally:
        db.close()

async def start_update_worker():
    # Hoãn lần quét đầu: tránh crawl toàn bộ truyện ngay khi server khởi động/auto-reload
    # (uvicorn --reload restart mỗi lần lưu file -> nếu không hoãn sẽ hammer nguồn liên tục).
    await asyncio.sleep(STARTUP_DELAY_SECONDS)
    while True:
        db = SessionLocal()
        try:
            novels = db.query(crud.models.Novel).all()
        finally:
            db.close()
        for novel in novels:
            await asyncio.get_running_loop().run_in_executor(None, sync_update_novel, novel.id)
        await asyncio.sleep(UPDATE_INTERVAL_SECONDS)
