import re
from typing import List, Optional

import requests
from bs4 import BeautifulSoup

from .base_scraper import BaseScraper
from ..schemas import ChapterMeta, NovelMeta

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
}

class MetruyenScraper(BaseScraper):
    def can_handle(self, url: str) -> bool:
        return "metruyen" in url or "m.truyen" in url

    def fetch_novel(self, url: str) -> NovelMeta:
        response = requests.get(url, headers=HEADERS, timeout=20)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")

        title = soup.find("h1")
        author = soup.find("a", href=re.compile(r"Tac-gia")) or soup.find(text=re.compile(r"Tác giả"))
        cover = soup.select_one("img.book-cover") or soup.select_one("meta[property='og:image']")
        description = soup.select_one("div.book-intro") or soup.select_one("div.desc")
        genre_tags = soup.select("a[href*='the-loai']")

        chapters = self._find_chapters(soup)

        return NovelMeta(
            title=self.normalize_text(title.get_text()) if title else "Không rõ",
            cover_url=cover["src"] if cover and cover.has_attr("src") else cover["content"] if cover else None,
            author=self.normalize_text(author.get_text()) if hasattr(author, "get_text") else None,
            genres=", ".join(self.normalize_text(a.get_text()) for a in genre_tags) if genre_tags else None,
            description=self.normalize_text(description.get_text()) if description else None,
            source_url=url,
            status=None,
            chapters=chapters,
        )

    def _find_chapters(self, soup: BeautifulSoup) -> List[ChapterMeta]:
        anchors = soup.select("a.chapter-item" ) or soup.select("a[href*='chuong-']")
        chapters = []
        for anchor in anchors:
            href = anchor.get("href")
            text = anchor.get_text(strip=True)
            if not href or not text:
                continue
            number = self._extract_number(text)
            chapters.append(ChapterMeta(title=text, url=href, number=number))
        return sorted(chapters, key=lambda c: c.number)

    def _extract_number(self, text: str) -> int:
        match = re.search(r"(\d+)", text)
        return int(match.group(1)) if match else 0

    def fetch_chapter(self, url: str) -> str:
        response = requests.get(url, headers=HEADERS, timeout=20)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")
        content = soup.select_one("div#htmlContent") or soup.select_one("div.chapter-content") or soup.select_one("article")
        return self.normalize_content(content.get_text(separator="\n")) if content else ""
