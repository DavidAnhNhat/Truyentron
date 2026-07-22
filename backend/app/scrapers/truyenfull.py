import re
import time
from typing import List, Optional

import requests
from bs4 import BeautifulSoup

from .base_scraper import BaseScraper
from ..schemas import ChapterMeta, NovelMeta

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
}

# Mục lục truyenfull được phân trang theo URL dạng /{slug}/trang-{N}/, ~50 chương mỗi trang.
LIST_PAGE_DELAY = 0.25      # giây nghỉ giữa các request trang mục lục (lịch sự, tránh bị chặn)
MAX_LIST_PAGES = 1000       # chặn an toàn: 1000 trang * ~50 = ~50.000 chương

# Đoạn path đầu tiên của những URL KHÔNG phải trang truyện. Dùng để _path_slug
# trả về "" thay vì tưởng nhầm "the-loai" hay "tim-kiem" là tên một truyện.
NON_NOVEL_SEGMENTS = {
    "", "the-loai", "tac-gia", "tim-kiem", "danh-sach", "truyen-hot",
    "truyen-moi", "truyen-full", "dang-theo-doi", "lich-su",
}

# Tái sử dụng 1 kết nối (connection pooling) cho mọi request -> nhanh và ổn định hơn.
SESSION = requests.Session()
SESSION.headers.update(HEADERS)

class TruyenfullScraper(BaseScraper):
    def can_handle(self, url: str) -> bool:
        return "truyenfull" in url or "truyenfull.vn" in url

    def _get_soup(self, url: str, retries: int = 3) -> BeautifulSoup:
        # Retry + backoff: tránh mất nguyên 1 trang mục lục (~50 chương) chỉ vì 1 lỗi mạng tạm thời.
        last_exc = None
        for attempt in range(retries):
            try:
                response = SESSION.get(url, timeout=20)
                response.raise_for_status()
                return BeautifulSoup(response.text, "html.parser")
            except requests.RequestException as exc:
                last_exc = exc
                time.sleep(1.5 * (attempt + 1))
        raise last_exc

    @classmethod
    def _path_slug(cls, url: str) -> str:
        """Lấy slug truyện (đoạn path đầu tiên), vd .../ban-hoc-so-7/... -> 'ban-hoc-so-7'.

        Trả về "" khi đoạn path đầu KHÔNG phải tên truyện (trang chủ, /trang-5/,
        trang thể loại...). Mọi nơi dùng slug đều phải hiểu "" nghĩa là "không
        biết truyện nào" và từ chối nhận chương — xem _collect_chapters.
        """
        match = re.search(r"https?://[^/]+/([^/?#]+)", url or "")
        if not match:
            return ""
        slug = match.group(1)
        if slug in NON_NOVEL_SEGMENTS or re.fullmatch(r"trang-\d+", slug):
            return ""
        return slug

    @staticmethod
    def _novel_base_url(url: str) -> str:
        """Đưa mọi dạng URL của một truyện về đúng trang mục lục ĐẦU TIÊN.

        Người đọc thường dán thẳng đường dẫn đang xem dở, vd .../trang-5/#list-chapter.
        Giữ nguyên dạng đó thì vòng lặp phân trang (vốn chạy từ trang 2) không bao
        giờ tải trang 1 -> mất trắng ~50 chương đầu, và mỗi lần tự cập nhật sau này
        lại thiếu đúng chỗ ấy.
        """
        clean = (url or "").split("#")[0].split("?")[0]
        clean = re.sub(r"/trang-\d+/?$", "/", clean)
        if not clean.endswith("/"):
            clean += "/"
        return clean

    def fetch_novel(self, url: str) -> NovelMeta:
        # Lọc chương theo slug NGƯỜI DÙNG YÊU CẦU, không theo URL sau redirect.
        # Nguồn thỉnh thoảng đá về trang chủ hoặc sang truyện khác; tin vào trang
        # đích nghĩa là lặng lẽ tải nhầm cả một bộ truyện khác vào thư viện.
        base_url = self._novel_base_url(url)
        slug = self._path_slug(base_url)
        if not slug:
            raise ValueError(f"Không nhận ra tên truyện trong đường dẫn: {url}")

        response = SESSION.get(base_url, timeout=20)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")

        title = soup.find("h3", class_="title") or soup.find("h1")
        author = soup.find(text=re.compile(r"Tác giả"))
        cover = soup.select_one("img.avatar") or soup.select_one("meta[property='og:image']")
        description = soup.select_one("div.desc") or soup.select_one("div.description")
        genre_tags = soup.select("a[href*='the-loai']")

        chapters = self._find_chapters(soup, slug)
        # Không đọc được chương nào = trang trả về không phải mục lục của truyện
        # này (bị chặn, bị đá về trang chủ, đổi slug). Báo lỗi ra hẳn, vì im lặng
        # lưu một truyện rỗng rồi để bản cập nhật nền đắp dần vào mới là thứ đã
        # tạo ra mớ dữ liệu lẫn lộn trước đây.
        if not chapters:
            raise ValueError(f"Không đọc được danh sách chương của truyện: {base_url}")

        return NovelMeta(
            title=self.normalize_text(title.get_text()) if title else "Không rõ",
            cover_url=cover["src"] if cover and cover.has_attr("src") else cover["content"] if cover else None,
            author=self.normalize_text(author.split(":")[-1]) if author else None,
            genres=", ".join(self.normalize_text(a.get_text()) for a in genre_tags) if genre_tags else None,
            description=self.normalize_text(description.get_text()) if description else None,
            # Lưu bản đã chuẩn hoá: bản cập nhật nền dùng lại đúng URL này, nên
            # nó phải luôn trỏ về trang 1 chứ không phải trang người dùng dán vào.
            source_url=base_url,
            status=None,
            chapters=chapters,
        )

    def _collect_chapters(self, soup: BeautifulSoup, slug: str) -> List[ChapterMeta]:
        """Lấy danh sách chương trên MỘT trang mục lục, CHỈ thuộc đúng truyện `slug`."""
        # Không biết đang đọc mục lục của truyện nào thì KHÔNG nhận gì cả.
        # Trang nào trên nguồn cũng có widget "mới cập nhật" trỏ sang truyện
        # khác, nên nhận bừa ở đây là kéo nguyên truyện lạ vào thư viện.
        if not slug:
            return []

        anchors = soup.select("#list-chapter a, .chapter-list a, .list-chapter a")
        if not anchors:
            anchors = soup.select("a[href*='/chuong-']")
        marker = f"/{slug}/chuong-"  # vd /ban-hoc-so-7-nam-tri-bac/chuong-
        chapters = []
        for anchor in anchors:
            href = anchor.get("href")
            text = anchor.get_text(strip=True)
            if not href or not text:
                continue
            if marker not in href:
                continue
            number = self._extract_number(href, text)
            chapters.append(ChapterMeta(title=text, url=href, number=number))
        return chapters

    def _pagination_template(self, soup: BeautifulSoup, slug: str):
        """Đọc khối .pagination để tìm template URL phân trang và số trang lớn nhất.

        CHỈ xét link phân trang thuộc đúng truyện `slug` -> tránh "cướp" template từ
        widget phân trang của truyện khác (vốn làm gán nhầm chương truyện khác).
        Lấy template TỪ CHÍNH link phân trang nên tự khớp redirect/đổi slug.
        Trả về (template_có_{page}, max_page); không phân trang -> (None, 1).
        """
        # Cùng lý do như _collect_chapters: không biết truyện nào thì không được
        # nhận template của bất kỳ ai. Trước đây chỗ này "mở toang" khi slug rỗng,
        # nên nó bám vào khối phân trang của truyện khác rồi cào sạch truyện đó.
        if not slug:
            return None, 1

        template, max_page = None, 1
        marker = f"/{slug}/trang-"
        for anchor in soup.select("ul.pagination a, .pagination a"):
            href = anchor.get("href") or ""
            if marker not in href:  # bỏ pagination của truyện/widget khác
                continue
            match = re.search(r"trang-(\d+)", href)
            if not match:
                continue
            page = int(match.group(1))
            if page >= max_page:
                max_page = page
                # Bỏ fragment để URL trang sau sạch sẽ, tránh /trang-2/#list-chapter
                template = re.sub(r"trang-\d+", "trang-{page}", href.split("#")[0])
        return template, max_page

    def _find_chapters(self, soup: BeautifulSoup, slug: str) -> List[ChapterMeta]:
        """`soup` phải là TRANG 1 của mục lục — vòng lặp dưới bắt đầu từ trang 2."""
        chapters = self._collect_chapters(soup, slug)
        seen = {c.url for c in chapters}

        template, max_page = self._pagination_template(soup, slug)
        if template:
            max_page = min(max_page, MAX_LIST_PAGES)
            for page in range(2, max_page + 1):
                page_url = template.format(page=page)
                try:
                    page_soup = self._get_soup(page_url)
                except requests.RequestException:
                    continue  # 1 trang mục lục lỗi không được làm hỏng cả danh sách
                added = 0
                for chapter in self._collect_chapters(page_soup, slug):
                    if chapter.url not in seen:
                        seen.add(chapter.url)
                        chapters.append(chapter)
                        added += 1
                # Nguồn "kẹp" trang vượt quá thực tế về trang cuối -> không có chương mới -> dừng.
                if added == 0:
                    break
                time.sleep(LIST_PAGE_DELAY)

        return sorted(chapters, key=lambda c: c.number)

    def _extract_number(self, href: str, text: str = "") -> int:
        # Ưu tiên số trong URL (vd .../chuong-1601/) vì chính xác hơn tiêu đề.
        match = re.search(r"chuong-(\d+)", href or "")
        if not match:
            match = re.search(r"(\d+)", text or "")
        return int(match.group(1)) if match else 0

    def fetch_chapter(self, url: str) -> str:
        soup = self._get_soup(url)
        content = soup.select_one("div#chapter-c") or soup.select_one("div.chapter-content") or soup.select_one("div.entry-content")
        return self.normalize_content(content.get_text(separator="\n")) if content else ""
