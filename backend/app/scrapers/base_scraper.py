import re
from abc import ABC, abstractmethod
from typing import List

from ..schemas import ChapterMeta, NovelMeta

class BaseScraper(ABC):
    @abstractmethod
    def can_handle(self, url: str) -> bool:
        pass

    @abstractmethod
    def fetch_novel(self, url: str) -> NovelMeta:
        pass

    @abstractmethod
    def fetch_chapter(self, url: str) -> str:
        pass

    @staticmethod
    def normalize_text(value: str) -> str:
        return " ".join(value.split()).strip()

    @staticmethod
    def normalize_content(value: str) -> str:
        """Tách đoạn văn, loại khoảng trắng thừa và dòng trống liên tiếp."""
        text = value.replace("\r\n", "\n").replace("\r", "\n")
        text = re.sub(r"\n{3,}", "\n\n", text)
        paragraphs = []
        for line in text.splitlines():
            cleaned = " ".join(line.split()).strip()
            if cleaned:
                paragraphs.append(cleaned)
        return "\n\n".join(paragraphs)

    @staticmethod
    def build_chapter_meta(title: str, url: str, number: int) -> ChapterMeta:
        return ChapterMeta(title=BaseScraper.normalize_text(title), url=url, number=number)
