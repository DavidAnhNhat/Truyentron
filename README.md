# Thư Viện Truyện Cá Nhân

Ứng dụng đọc truyện cá nhân bằng FastAPI + React + Tailwind + SQLite.

## Cấu trúc dự án

- `backend/` - FastAPI backend, crawler plugin, SQLite database
- `frontend/` - React + TypeScript + Tailwind frontend

## Cài đặt

### Backend

1. Mở terminal và chuyển đến thư mục backend:
   ```bash
   cd /Users/anhnhat/Desktop/Truyen/backend
   ```
2. Tạo môi trường ảo và cài phụ thuộc:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install --upgrade pip
   pip install -r requirements.txt
   ```
3. Chạy backend:
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend

1. Chuyển đến thư mục frontend:
   ```bash
   cd /Users/anhnhat/Desktop/Truyen/frontend
   ```
2. Cài đặt dependencies:
   ```bash
   npm install
   ```
3. Chạy giao diện:
   ```bash
   npm run dev
   ```

## Sử dụng

1. Mở frontend tại `http://localhost:3000`.
2. Dán link truyện vào tab `Nhập truyện`.
3. Lưu truyện và chờ hệ thống tải chương trong nền.
4. Mở tab `Đọc truyện` để đọc và lưu tiến độ.

## Chức năng chính

- Nhập truyện bằng URL và tự động lấy metadata
- Tải chương về SQLite
- Thư viện cá nhân, tìm kiếm truyện
- Giao diện đọc tối giản, chế độ Dark/Light
- Lưu tiến độ đọc
- Crawler plugin module cho nhiều website

## Lưu ý

- Backend lưu dữ liệu vào `backend/novel_library.db`
- Crawler hiện tại hỗ trợ mẫu cho `truyenfull`, `metruyen`, `bachngocsach`
- Với website mới, tạo scraper mới trong `backend/app/scrapers`
