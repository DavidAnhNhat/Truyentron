from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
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
