from datetime import datetime
from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .database import Base

class Novel(Base):
    __tablename__ = "novels"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    cover_url = Column(String, nullable=True)
    author = Column(String, index=True, nullable=True)
    genres = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    source_url = Column(String, unique=True, nullable=False)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    chapters = relationship("Chapter", back_populates="novel", cascade="all, delete-orphan")
    progress = relationship("ReadingProgress", back_populates="novel", uselist=False)
    favorites = relationship("Favorite", back_populates="novel")
    bookmarks = relationship("Bookmark", back_populates="novel")
    notes = relationship("Note", back_populates="novel")
    updates = relationship("UpdateLog", back_populates="novel")
    
    @property
    def chapter_count(self) -> int:
        return len(self.chapters) if self.chapters else 0

class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False)
    title = Column(String, nullable=False)
    url = Column(String, nullable=False)
    number = Column(Integer, index=True, nullable=False)
    content = Column(Text, nullable=True)
    downloaded_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="chapters")

class ReadingProgress(Base):
    __tablename__ = "reading_progress"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False, unique=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    position = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="progress")

class Favorite(Base):
    __tablename__ = "favorites"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False, unique=True)
    added_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="favorites")

class Bookmark(Base):
    __tablename__ = "bookmarks"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    quote = Column(Text, nullable=True)
    location = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="bookmarks")

class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    text = Column(Text, nullable=False)
    location = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="notes")

class UpdateLog(Base):
    __tablename__ = "update_logs"

    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=False)
    chapters_added = Column(Integer, nullable=False)
    checked_at = Column(DateTime, default=datetime.utcnow)

    novel = relationship("Novel", back_populates="updates")

class ReadingSession(Base):
    """Một lượt đọc một chương: nền tảng cho mọi thống kê thời gian/tốc độ.

    Đây là bảng CHỈ THÊM (append-only), khác hẳn reading_progress vốn chỉ giữ
    một mốc cuối mỗi truyện. Có bảng này mới dựng được biểu đồ theo ngày/tuần/tháng.

    - client_id: mã do trình duyệt sinh, để đẩy lại nhiều lần mà không nhân đôi
      bản ghi (một phiên được chốt điểm nhiều lần: lúc ẩn tab, lúc rời chương).
    - novel_id nullable + novel_title chụp lại: xoá truyện KHÔNG được xoá lịch sử
      đọc, nếu không dọn thư viện là bay luôn số giờ đã đọc của truyện đó.
    - started_at_ms: mốc epoch mili-giây tuyệt đối; việc chia khung theo ngày
      giờ ĐỊA PHƯƠNG để phía trình duyệt lo, server không đụng vào múi giờ.
    """
    __tablename__ = "reading_sessions"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String, unique=True, index=True, nullable=False)
    novel_id = Column(Integer, ForeignKey("novels.id"), nullable=True, index=True)
    novel_title = Column(String, nullable=True)
    chapter_id = Column(Integer, nullable=True)
    chapter_number = Column(Integer, nullable=True)
    words = Column(Integer, default=0)
    active_ms = Column(BigInteger, default=0)
    started_at_ms = Column(BigInteger, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
