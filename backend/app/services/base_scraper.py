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
    def parse_chapter_list(anchors) -> List[ChapterMeta]:
        chapters = []
        for anchor in anchors:
            url = anchor.get("href")
            title = anchor.get_text(strip=True)
            if not url or not title:
                continue
            try:
                number = int(title.split()[-1].replace("Chương", "").replace("Ch", "").strip())
            except ValueError:
                number = len(chapters) + 1
            chapters.append(ChapterMeta(title=title, url=url, number=number))
        return chapters
