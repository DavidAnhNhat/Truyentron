import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker

# Thứ tự ưu tiên: DATABASE_URL (Postgres) → DB_PATH (đĩa gắn thêm) → file nằm
# cạnh package (chỉ dành cho lúc chạy máy cá nhân).
#
# Trước đây đường dẫn là "./novel_library.db" — bám theo thư mục làm việc của
# tiến trình, nên chỉ cần chạy uvicorn từ chỗ khác là trỏ nhầm sang file rỗng.
# Nguy hơn: trên máy chủ dùng đĩa tạm, cả file lẫn truyện đã lưu biến mất sau
# mỗi lần restart. Cấu hình qua biến môi trường để nơi lưu trữ tách khỏi code.


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if url:
        # Render cấp DSN mở đầu bằng "postgres://", SQLAlchemy 2.x chỉ nhận
        # "postgresql://".
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql://", 1)
        return url

    db_path = os.getenv("DB_PATH", "").strip()
    if not db_path:
        db_path = str(Path(__file__).resolve().parent.parent / "novel_library.db")
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{db_path}"


SQLALCHEMY_DATABASE_URL = _database_url()
IS_SQLITE = SQLALCHEMY_DATABASE_URL.startswith("sqlite")

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False} if IS_SQLITE else {},
    # Kết nối Postgres để rảnh lâu hay bị phía máy chủ đóng. Kiểm tra trước khi
    # tái sử dụng để request đầu tiên sau lúc ngủ không chết vì kết nối hỏng.
    pool_pre_ping=not IS_SQLITE,
)

if IS_SQLITE:
    # Worker cập nhật chương chạy nền ghi song song với request đang đọc. Ở chế
    # độ rollback journal mặc định, một lượt ghi sẽ khoá cả file và request đọc
    # đổ lỗi "database is locked". WAL cho phép đọc và ghi cùng lúc.
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def active_backend() -> str:
    """Tên kho dữ liệu đang dùng: 'postgresql' (bền vững, sống qua restart) hay
    'sqlite' (nằm trên đĩa — tạm nếu là free tier). /api/health trả giá trị này
    để xác nhận từ trình duyệt là fix đã ăn, không phải đoán mò."""
    return "sqlite" if IS_SQLITE else "postgresql"
