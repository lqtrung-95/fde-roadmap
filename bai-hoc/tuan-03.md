# Chặng 3

## 0 | SQL từ join tới window function
Dựng Postgres trong 1 phút:
```bash
docker run --name kyb-db -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:16
docker exec -it kyb-db psql -U postgres
```

Tạo dữ liệu để chơi:
```sql
CREATE TABLE co (id int, name text);
CREATE TABLE ck (company_id int, result text, at date);
INSERT INTO co VALUES (1,'An'),(2,'Bình'),(3,'Chi');
INSERT INTO ck VALUES (1,'fail','2026-01-01'),(1,'pass','2026-02-01'),(2,'pass','2026-01-15');
```

### JOIN và LEFT JOIN
Hai danh sách học sinh và bài nộp. `JOIN` chỉ giữ bạn có nộp bài. `LEFT JOIN` giữ tất cả, ai chưa nộp để trống.
```sql
SELECT co.name, ck.result FROM co LEFT JOIN ck ON ck.company_id = co.id;
-- An fail | An pass | Bình pass | Chi (trống)
```
**Bẫy:** An xuất hiện hai lần vì có hai lần kiểm. Cộng doanh thu sau khi join là bị nhân đôi.

Tìm công ty chưa được kiểm lần nào:
```sql
SELECT name FROM co
WHERE NOT EXISTS (SELECT 1 FROM ck WHERE ck.company_id = co.id);  -- Chi
```

### GROUP BY và HAVING
`WHERE` lọc từng dòng trước khi gộp. `HAVING` lọc nhóm sau khi gộp.
```sql
SELECT company_id, count(*) FROM ck GROUP BY company_id HAVING count(*) > 1;
```

### NULL không bằng gì cả
`NULL = NULL` không ra đúng, phải viết `IS NULL`. `count(result)` bỏ qua dòng trống, `count(*)` thì không.

### CTE: đặt tên cho từng bước
```sql
WITH latest AS (
  SELECT *, row_number() OVER (PARTITION BY company_id ORDER BY at DESC) AS rn FROM ck
)
SELECT co.name, latest.result
FROM co LEFT JOIN latest ON latest.company_id = co.id AND latest.rn = 1;
-- An pass | Bình pass | Chi (trống)
```
Đọc từ trên xuống như đọc truyện. Để ý `rn = 1` nằm trong `ON`: nếu để ở `WHERE`, Chi sẽ biến mất.

### EXPLAIN ANALYZE: hỏi database vì sao chậm
```sql
CREATE TABLE big AS SELECT g AS id, g % 1000 AS company_id FROM generate_series(1,1000000) g;
EXPLAIN ANALYZE SELECT * FROM big WHERE company_id = 7;
CREATE INDEX ON big (company_id);
ANALYZE big;
EXPLAIN ANALYZE SELECT * FROM big WHERE company_id = 7;
```
Lần đầu bạn thấy `Seq Scan`: lật từng trang. Sau khi có index thường thấy `Bitmap Heap Scan` hoặc `Index Scan`, thời gian giảm mạnh.

Đọc ba thứ: kiểu quét, số dòng dự đoán so với thật, và bước tốn thời gian nhất. Database **không** dùng index khi điều kiện khớp phần lớn bảng, vì lật hết còn nhanh hơn.

**Tự thử:** viết truy vấn ra công ty có lần kiểm mới nhất là `fail`. Với dữ liệu trên phải ra rỗng. Nếu ra An, bạn đang xét cả lần kiểm cũ.

## 1 | Thiết kế bảng cho KYB
Mỗi loại đồ một ngăn tủ. Mỗi ngăn có quy định cái gì được bỏ vào.
```sql file=migrations/001_init.sql
CREATE TABLE companies (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       text NOT NULL CHECK (name <> ''),
    tax_code   text NOT NULL UNIQUE CHECK (tax_code ~ '^[0-9]{10}$'),
    status     text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ownership (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id       bigint NOT NULL REFERENCES companies (id),
    owner_company_id bigint REFERENCES companies (id),
    owner_person     text,
    pct              numeric NOT NULL CHECK (pct > 0 AND pct <= 100),
    CHECK (num_nonnulls(owner_company_id, owner_person) = 1)
);
CREATE INDEX ON ownership (company_id);

CREATE TABLE documents (
    id          uuid PRIMARY KEY,
    company_id  bigint NOT NULL REFERENCES companies (id),
    kind        text NOT NULL,
    uploaded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON documents (company_id);

CREATE TABLE audit_log (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id bigint NOT NULL REFERENCES companies (id),
    actor      text NOT NULL,
    action     text NOT NULL,
    at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON audit_log (company_id, at DESC);
```

### Vì sao thiết kế như vậy
- **Ràng buộc nằm trong database.** Code có thể có lỗi, có thể có script chạy tay. Database là chốt cuối.
- **`timestamptz`, không dùng `timestamp`.** Khách ở nhiều múi giờ.
- **Chủ sở hữu là công ty hoặc người, đúng một trong hai.** `num_nonnulls(...) = 1` cấm trường hợp trống cả hai hoặc có cả hai.
- **Audit log chỉ thêm.** Sai thì ghi dòng mới, không sửa dòng cũ.
- **Postgres không tự tạo index cho khoá ngoại**, nên phải tự thêm.

Tên người ở đây lưu bằng chữ cho dễ học. Hệ thống thật cần bảng người riêng, vì hai người có thể trùng tên.

**Tự thử:** khách muốn lưu "ai đại diện pháp luật, từ ngày nào tới ngày nào". Vẽ bảng. Gợi ý: cột ngày kết thúc cho phép trống nghĩa là đang giữ chức.

## 2 | Nối API với Postgres
### Migration: nhật ký sửa nhà
Mỗi lần đổi cấu trúc là một file đánh số. File đã chạy thì không sửa nữa, muốn đổi thì viết file mới.
```python file=kyb/migrate.py
import os
from pathlib import Path

import psycopg

FOLDER = Path(__file__).parent.parent / "migrations"


def migrate(url: str, folder: Path = FOLDER) -> list[str]:
    applied = []
    with psycopg.connect(url) as conn:
        # hai máy cùng khởi động thì chỉ một máy được chạy migration
        conn.execute("SELECT pg_advisory_xact_lock(4207)")
        conn.execute("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)")
        done = {row[0] for row in conn.execute("SELECT name FROM schema_migrations")}
        for path in sorted(folder.glob("*.sql")):
            if path.name not in done:
                conn.execute(path.read_text(encoding="utf-8"))
                conn.execute("INSERT INTO schema_migrations VALUES (%s)", [path.name])
                applied.append(path.name)
    return applied


if __name__ == "__main__":
    print("đã chạy:", migrate(os.environ["DATABASE_URL"]))
```
Dự án lớn dùng Alembic. Ý tưởng y hệt, chỉ nhiều tính năng hơn.

### Kho Postgres
```python file=kyb/pg_store.py
from psycopg import Connection, errors
from psycopg.rows import class_row

from kyb.schemas import CompanyIn, CompanyOut
from kyb.store import Duplicate

COLS = "id, name, tax_code, status"


class PgStore:
    """Kết nối phải ở chế độ autocommit; mỗi hàm tự mở transaction của mình."""

    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def _one(self, sql: str, params: list) -> CompanyOut | None:
        with self.conn.cursor(row_factory=class_row(CompanyOut)) as cur:
            return cur.execute(sql, params).fetchone()

    def _log(self, company_id: int, actor: str, action: str) -> None:
        self.conn.execute(
            "INSERT INTO audit_log (company_id, actor, action) VALUES (%s, %s, %s)",
            [company_id, actor, action],
        )

    def create(self, data: CompanyIn, actor: str) -> CompanyOut:
        try:
            with self.conn.transaction():
                company = self._one(
                    f"INSERT INTO companies (name, tax_code) VALUES (%s, %s) RETURNING {COLS}",
                    [data.name, data.tax_code],
                )
                assert company is not None
                self._log(company.id, actor, "create")
                return company
        except errors.UniqueViolation:
            raise Duplicate(data.tax_code) from None

    def get(self, company_id: int) -> CompanyOut | None:
        return self._one(f"SELECT {COLS} FROM companies WHERE id = %s", [company_id])

    def list(self, after_id: int, limit: int) -> list[CompanyOut]:
        with self.conn.cursor(row_factory=class_row(CompanyOut)) as cur:
            return cur.execute(
                f"SELECT {COLS} FROM companies WHERE id > %s ORDER BY id LIMIT %s",
                [after_id, limit],
            ).fetchall()

    def set_status(self, company_id: int, status: str, actor: str) -> CompanyOut | None:
        with self.conn.transaction():
            company = self._one(
                f"UPDATE companies SET status = %s WHERE id = %s RETURNING {COLS}",
                [status, company_id],
            )
            if company:
                self._log(company_id, actor, status)
            return company
```
**Hai luật sống còn:**
1. Giá trị từ người dùng luôn đi qua `%s`, không bao giờ nối chuỗi. `f"... = '{name}'"` là mở cửa cho SQL injection. Ở trên chỉ nối `COLS`, hằng số do ta viết.
2. Không hỏi "đã có chưa" rồi mới thêm. Cứ thêm và bắt `UniqueViolation`, vì hai người có thể bấm cùng lúc.

### Đổi ổ cắm
```python file=kyb/deps.py
import os
from collections.abc import Iterator
from functools import lru_cache

from psycopg_pool import ConnectionPool

from kyb.pg_store import PgStore
from kyb.store import Store


@lru_cache
def pool() -> ConnectionPool:
    return ConnectionPool(
        os.environ["DATABASE_URL"], min_size=1, max_size=10, kwargs={"autocommit": True}, open=True
    )


def get_store() -> Iterator[Store]:
    with pool().connection() as conn:
        yield PgStore(conn)
```
Pool giống dàn xe đạp dùng chung: lấy một chiếc, đi xong trả lại, không mua xe mới mỗi chuyến.

**Vì sao transaction nằm trong hàm của kho, không nằm ở `get_store`?** Phần sau `yield` có thể chạy khi phản hồi đã gửi đi. Nếu commit ở đó mà lỗi, khách đã thấy "thành công" rồi.

### Test với database thật
```python file=tests/conftest.py
import os

import psycopg
import pytest

from kyb.migrate import migrate

URL = os.environ.get("TEST_DATABASE_URL")


@pytest.fixture
def conn():
    if not URL:
        pytest.skip("chưa đặt TEST_DATABASE_URL")
    with psycopg.connect(URL, autocommit=True) as c:
        c.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public")  # chỉ dùng database test
        migrate(URL)
        yield c
```
```python file=tests/test_pg_store.py
import pytest

from kyb.pg_store import PgStore
from kyb.schemas import CompanyIn
from kyb.store import Duplicate


def test_create_writes_audit(conn):
    store = PgStore(conn)
    c = store.create(CompanyIn(name="A", tax_code="0312345678"), actor="lan")
    assert store.get(c.id) == c
    assert conn.execute("SELECT actor, action FROM audit_log").fetchall() == [("lan", "create")]


def test_duplicate_leaves_no_trace(conn):
    store = PgStore(conn)
    data = CompanyIn(name="A", tax_code="0312345678")
    store.create(data, "lan")
    with pytest.raises(Duplicate):
        store.create(data, "lan")
    assert conn.execute("SELECT count(*) FROM audit_log").fetchone() == (1,)


def test_missing_company_is_not_logged(conn):
    assert PgStore(conn).set_status(99, "approved", "lan") is None
    assert conn.execute("SELECT count(*) FROM audit_log").fetchone() == (0,)
```
```bash
docker exec kyb-db createdb -U postgres kyb_test
export TEST_DATABASE_URL=postgresql://postgres:dev@localhost:5432/kyb_test
uv run pytest -q
```
`test_api.py` của chặng 2 vẫn xanh mà không sửa dòng nào. Đó là phần thưởng của việc tách ổ cắm.

**Tự thử:** xoá `with self.conn.transaction()` trong `create`, cho `_log` ném lỗi. Công ty có được tạo mà không có nhật ký không?

## 3 | Hỏi chuyện một người làm FDE
Bạn không xin việc. Bạn xin 20 phút để hiểu nghề. Người ta dễ nhận lời hơn nhiều.

### Tin nhắn mẫu
> Hi Minh, I'm a frontend engineer moving toward forward-deployed work. I saw you deploy AI systems for logistics customers. Could I ask you four questions about what a normal week looks like? 20 minutes, any time that suits you. If a call is too much, I'm happy to send them here.

Tin này tốt vì ngắn, nói rõ đã đọc về họ, và cho họ lối thoát.

### Sáu câu hỏi, theo thứ tự
1. Tuần vừa rồi anh làm những việc gì, mỗi việc chiếm bao nhiêu phần?
2. Lần triển khai gần nhất vướng ở đâu?
3. Bao nhiêu phần trăm là viết code chạy production?
4. Người mới hay sai ở điểm gì?
5. Nếu tuyển người từ frontend, anh muốn thấy bằng chứng gì?
6. Còn ai em nên hỏi chuyện nữa không?

Ghi nguyên văn, đặc biệt là câu 2 và 4. Trong 24 giờ, nhắn cảm ơn kèm một điều cụ thể bạn sẽ làm khác đi.

**Tự thử:** gửi 5 tin. Có người không trả lời là bình thường, nên đừng gửi một rồi ngồi chờ.

## 4 | Tìm chủ sở hữu cuối cùng
Như búp bê Nga: mở công ty A thấy công ty B, mở B thấy Lan. Mỗi lần mở thì nhân tỉ lệ.
```python file=kyb/ubo.py
from decimal import Decimal

from psycopg import Connection

SQL = """
WITH RECURSIVE walk AS (
    SELECT owner_company_id, owner_person, pct, ARRAY[company_id] AS path
    FROM ownership
    WHERE company_id = %(id)s
  UNION ALL
    SELECT o.owner_company_id, o.owner_person, walk.pct * o.pct / 100,
           walk.path || o.company_id
    FROM walk
    JOIN ownership o ON o.company_id = walk.owner_company_id
    WHERE o.company_id <> ALL (walk.path)
)
SELECT owner_person, sum(pct)
FROM walk
WHERE owner_person IS NOT NULL
GROUP BY owner_person
HAVING sum(pct) >= %(min_pct)s
ORDER BY sum(pct) DESC, owner_person
"""


def beneficial_owners(
    conn: Connection, company_id: int, min_pct: int = 25
) -> list[tuple[str, Decimal]]:
    return conn.execute(SQL, {"id": company_id, "min_pct": min_pct}).fetchall()
```
- Phần trên `UNION ALL` là tầng đầu tiên. Phần dưới lấy kết quả vừa có để mở tầng tiếp.
- `path` ghi các công ty đã đi qua. Gặp lại thì dừng, nhờ vậy sở hữu vòng tròn không chạy mãi.

```python file=tests/test_ubo.py
from kyb.pg_store import PgStore
from kyb.schemas import CompanyIn
from kyb.ubo import beneficial_owners


def company(conn, code):
    return PgStore(conn).create(CompanyIn(name=code, tax_code=code), "test").id


def own(conn, company_id, pct, person=None, owner=None):
    conn.execute(
        "INSERT INTO ownership (company_id, owner_company_id, owner_person, pct)"
        " VALUES (%s, %s, %s, %s)",
        [company_id, owner, person, pct],
    )


def test_two_levels(conn):
    a, b = company(conn, "0000000001"), company(conn, "0000000002")
    own(conn, a, 60, owner=b)
    own(conn, a, 40, person="Minh")
    own(conn, b, 50, person="Lan")
    own(conn, b, 50, person="Hùng")
    assert dict(beneficial_owners(conn, a)) == {"Minh": 40, "Lan": 30, "Hùng": 30}


def test_circle_stops(conn):
    a, b = company(conn, "0000000001"), company(conn, "0000000002")
    own(conn, a, 100, owner=b)
    own(conn, b, 60, owner=a)
    own(conn, b, 40, person="Lan")
    assert dict(beneficial_owners(conn, a)) == {"Lan": 40}
```
**Hạn chế cần nói thật khi phỏng vấn:** với sở hữu vòng tròn, dừng lại chỉ cho con số gần đúng. Hồ sơ như vậy nên chuyển cho người xem. Ngưỡng 25% là giả định, quy định thật tuỳ từng nơi.
