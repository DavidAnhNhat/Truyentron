#!/usr/bin/env bash
# ── Chạy "Góc nhỏ" bằng MỘT lệnh ────────────────────────────────────────────
# Một server duy nhất phục vụ cả giao diện lẫn API tại http://localhost:8000.
# Mở đúng địa chỉ đó trên trình duyệt — ĐỪNG mở thẳng file frontend/dist/index.html.
set -e
cd "$(dirname "$0")"

echo "→ Build giao diện (frontend)…"
cd frontend
npm run build
cd ..

echo "→ Khởi động server tại http://localhost:8000 (Ctrl+C để dừng)…"
cd backend
# shellcheck disable=SC1091
source .venv/bin/activate
exec uvicorn app.main:app --port 8000
