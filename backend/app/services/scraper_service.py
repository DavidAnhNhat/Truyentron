import re
from typing import List, Optional

import requests
from bs4 import BeautifulSoup

from ..schemas import ChapterMeta, NovelMeta
from ..scrapers.base_scraper import BaseScraper
from ..scrapers.bachngocsach import BachNgocSachScraper
from ..scrapers.metruyen import MetruyenScraper
from ..scrapers.truyenfull import TruyenfullScraper

SUPPORTED_SCRAPERS = [TruyenfullScraper(), MetruyenScraper(), BachNgocSachScraper()]


def select_scraper_for_url(url: str) -> Optional[BaseScraper]:
    for scraper in SUPPORTED_SCRAPERS:
        if scraper.can_handle(url):
            return scraper
    return None


def import_novel_metadata(scraper: BaseScraper, url: str) -> NovelMeta:
    return scraper.fetch_novel(url)


def download_chapter_content(scraper: BaseScraper, chapter_url: str) -> str:
    return scraper.fetch_chapter(chapter_url)


def normalize_text(text: Optional[str]) -> Optional[str]:
    if not text:
        return None
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_html(url: str) -> BeautifulSoup:
    response = requests.get(url, timeout=20)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")
