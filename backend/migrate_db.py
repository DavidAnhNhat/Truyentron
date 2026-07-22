"""Chuyển dữ liệu từ file SQLite sang database đích (thường là Postgres).

Cách dùng — chạy từ trong thư mục backend/:

    DATABASE_URL='postgresql://user:pass@host/db' python migrate_db.py novel_library.db

Bỏ tham số thì script lấy file novel_library.db nằm cạnh nó. Đích được đọc từ
DATABASE_URL (hoặc DB_PATH) đúng như lúc ứng dụng chạy, nên không có chuyện
chép nhầm chỗ.

Chạy lại nhiều lần được: bản ghi nào đã có sẵn ở đích thì bỏ qua, không ghi đè.
"""

import sys
from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

from app import models
from app.database import IS_SQLITE, SQLALCHEMY_DATABASE_URL, Base
from app.database import engine as target_engine

# Thứ tự phải tôn trọng khoá ngoại: novel trước, rồi chapter, rồi những bảng
# tham chiếu tới cả hai.
MODELS = [
    models.Novel,
    models.Chapter,
    models.ReadingProgress,
    models.Favorite,
    models.Bookmark,
    models.Note,
    models.UpdateLog,
    models.ReadingSession,
]


def copy_table(model, source_session, target_session) -> tuple[int, int]:
    columns = [column.key for column in inspect(model).mapper.column_attrs]
    existing = {row[0] for row in target_session.query(model.id).all()}

    copied = skipped = 0
    for row in source_session.query(model).all():
        if row.id in existing:
            skipped += 1
            continue
        target_session.add(model(**{name: getattr(row, name) for name in columns}))
        copied += 1

    target_session.commit()
    return copied, skipped


def reset_sequences(target_session) -> None:
    """Postgres không tự đẩy sequence khi ta chèn id tường minh — không nắn lại
    thì bản ghi mới sẽ đụng id đã tồn tại và văng lỗi trùng khoá chính."""
    for model in MODELS:
        table = model.__tablename__
        target_session.execute(
            text(
                f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), "
                f"COALESCE((SELECT MAX(id) FROM {table}), 1))"
            )
        )
    target_session.commit()


def main() -> int:
    source_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "novel_library.db"
    if not source_path.exists():
        print(f"Không tìm thấy file nguồn: {source_path}")
        return 1

    if IS_SQLITE and Path(SQLALCHEMY_DATABASE_URL.replace("sqlite:///", "")) == source_path.resolve():
        print("Nguồn và đích là cùng một file. Đặt DATABASE_URL trỏ tới database đích trước khi chạy.")
        return 1

    print(f"Nguồn: {source_path}")
    print(f"Đích:  {SQLALCHEMY_DATABASE_URL.split('@')[-1]}")

    source_engine = create_engine(f"sqlite:///{source_path.resolve()}")
    SourceSession = sessionmaker(bind=source_engine)
    TargetSession = sessionmaker(bind=target_engine)

    Base.metadata.create_all(bind=target_engine)

    source_session, target_session = SourceSession(), TargetSession()
    try:
        for model in MODELS:
            copied, skipped = copy_table(model, source_session, target_session)
            print(f"  {model.__tablename__:<18} chép {copied:>5}, bỏ qua {skipped:>5}")

        if not IS_SQLITE:
            reset_sequences(target_session)
            print("Đã nắn lại sequence cho Postgres.")
    finally:
        source_session.close()
        target_session.close()

    print("Xong.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
