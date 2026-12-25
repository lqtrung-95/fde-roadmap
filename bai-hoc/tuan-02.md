# Chặng 2

## 0 | FastAPI: từ một dòng tới một API đàng hoàng
FastAPI giống Express có TypeScript và Zod gắn sẵn. Bạn khai báo hình dạng dữ liệu, nó tự kiểm, tự báo lỗi và tự viết tài liệu.

```python
from fastapi import FastAPI
app = FastAPI()

@app.get("/hello/{name}")
def hello(name: str, times: int = 1) -> dict:
    return {"message": f"Chào {name}! " * times}
```
Chạy `uv run uvicorn main:app --reload`, mở `/docs` là có trang thử API.

FastAPI đoán nguồn dữ liệu theo chữ ký hàm:
- `name` có trong đường dẫn, nên lấy từ đường dẫn.
- `times` là kiểu đơn giản, nên lấy từ query `?times=2`.
- Tham số là model Pydantic thì lấy từ body JSON.

### def hay async def?
- Thư viện bạn gọi có `await` (httpx async): dùng `async def`.
- Thư viện đồng bộ (psycopg thường): dùng `def`. FastAPI chạy nó ở luồng riêng.
- Tệ nhất là `async def` rồi gọi thư viện đồng bộ bên trong. Cả server đứng chờ.

### Mô tả dữ liệu
```python file=kyb/schemas.py
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

Name = Annotated[str, StringConstraints(min_length=1, max_length=200)]
TaxCode = Annotated[str, StringConstraints(pattern=r"^[0-9]{10}$")]
Status = Literal["pending", "approved", "rejected"]


class CompanyIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: Name
    tax_code: TaxCode


class CompanyOut(BaseModel):
    id: int
    name: str
    tax_code: str
    status: Status


class CompanyPage(BaseModel):
    data: list[CompanyOut]
    next_cursor: int | None


class StatusIn(BaseModel):
    status: Literal["approved", "rejected"]
```
Tách `In` và `Out` vì khách không được tự gửi `id` hay `status`. `extra="forbid"` báo lỗi khi khách gửi thừa trường, nhờ vậy họ biết mình gõ sai tên.

### Lỗi
```python
from fastapi import HTTPException
raise HTTPException(404, "không có công ty này")
```
Dữ liệu sai hình dạng thì FastAPI tự trả 422, bạn không phải viết gì.

**Tự thử:** gửi `{"name": "", "tax_code": "12"}` trong `/docs`, đọc kỹ phần lỗi trả về. Nó chỉ đúng trường nào, sai vì sao.

## 1 | Xây API hồ sơ doanh nghiệp
### Bước 1: tách nơi lưu dữ liệu
Hãy tưởng tượng ổ cắm điện. Chặng này cắm bộ nhớ tạm, chặng sau rút ra cắm Postgres, bóng đèn không cần biết.
```python file=kyb/store.py
from typing import Protocol

from kyb.schemas import CompanyIn, CompanyOut


class Duplicate(Exception):
    """Mã số thuế đã tồn tại."""


class Store(Protocol):
    def create(self, data: CompanyIn, actor: str) -> CompanyOut: ...
    def get(self, company_id: int) -> CompanyOut | None: ...
    def list(self, after_id: int, limit: int) -> list[CompanyOut]: ...
    def set_status(self, company_id: int, status: str, actor: str) -> CompanyOut | None: ...


class MemoryStore:
    def __init__(self) -> None:
        self.rows: dict[int, CompanyOut] = {}
        self.audit: list[tuple[str, int, str]] = []

    def create(self, data: CompanyIn, actor: str) -> CompanyOut:
        if any(c.tax_code == data.tax_code for c in self.rows.values()):
            raise Duplicate(data.tax_code)
        company = CompanyOut(id=len(self.rows) + 1, status="pending", **data.model_dump())
        self.rows[company.id] = company
        self.audit.append((actor, company.id, "create"))
        return company

    def get(self, company_id: int) -> CompanyOut | None:
        return self.rows.get(company_id)

    def list(self, after_id: int, limit: int) -> list[CompanyOut]:
        return [c for i, c in sorted(self.rows.items()) if i > after_id][:limit]

    def set_status(self, company_id: int, status: str, actor: str) -> CompanyOut | None:
        if company_id not in self.rows:
            return None
        company = self.rows[company_id].model_copy(update={"status": status})
        self.rows[company_id] = company
        self.audit.append((actor, company_id, status))
        return company
```
`Protocol` giống `interface`: class nào có đủ hàm là khớp, không cần `implements`.

### Bước 2: ổ cắm
```python file=kyb/deps.py
from kyb.store import MemoryStore, Store

_memory = MemoryStore()


def get_store() -> Store:
    return _memory
```

### Bước 3: các đường dẫn
```python file=kyb/main.py
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query

from kyb.auth import User, current_user, require
from kyb.deps import get_store
from kyb.documents import router as documents_router
from kyb.schemas import CompanyIn, CompanyOut, CompanyPage, StatusIn
from kyb.store import Duplicate, Store

app = FastAPI(title="KYB Copilot")
app.include_router(documents_router)
StoreDep = Annotated[Store, Depends(get_store)]
UserDep = Annotated[User, Depends(current_user)]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/companies", status_code=201)
def create_company(data: CompanyIn, store: StoreDep, user: UserDep) -> CompanyOut:
    try:
        return store.create(data, actor=user.name)
    except Duplicate:
        raise HTTPException(409, "mã số thuế đã tồn tại") from None


@app.get("/companies")
def list_companies(
    store: StoreDep,
    user: UserDep,
    after_id: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> CompanyPage:
    rows = store.list(after_id, limit + 1)
    page = rows[:limit]
    return CompanyPage(data=page, next_cursor=page[-1].id if len(rows) > limit else None)


@app.get("/companies/{company_id}")
def get_company(company_id: int, store: StoreDep, user: UserDep) -> CompanyOut:
    company = store.get(company_id)
    if company is None:
        raise HTTPException(404, "không có công ty này")
    return company


@app.post("/companies/{company_id}/status")
def decide(
    company_id: int,
    body: StatusIn,
    store: StoreDep,
    user: Annotated[User, Depends(require("reviewer"))],
) -> CompanyOut:
    company = store.set_status(company_id, body.status, actor=user.name)
    if company is None:
        raise HTTPException(404, "không có công ty này")
    return company
```

### Bước 4: nhận tài liệu
Ba điều phải nhớ khi nhận file từ người lạ: giới hạn kích thước, tự kiểm loại file, và **không dùng tên file họ gửi** để lưu.
```python file=kyb/documents.py
import os
import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, UploadFile

from kyb.auth import User, current_user
from kyb.deps import get_store
from kyb.store import Store

router = APIRouter()
MAX_BYTES = 10 * 1024 * 1024


def upload_dir() -> Path:
    path = Path(os.environ.get("UPLOAD_DIR", "uploads"))
    path.mkdir(parents=True, exist_ok=True)
    return path


@router.post("/companies/{company_id}/documents", status_code=201)
def upload(
    company_id: int,
    file: UploadFile,
    store: Annotated[Store, Depends(get_store)],
    user: Annotated[User, Depends(current_user)],
    folder: Annotated[Path, Depends(upload_dir)],
) -> dict[str, str | int]:
    if store.get(company_id) is None:
        raise HTTPException(404, "không có công ty này")
    content = file.file.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise HTTPException(413, "file quá 10 MB")
    if not content.startswith(b"%PDF-"):
        raise HTTPException(415, "chỉ nhận PDF")
    document_id = uuid.uuid4().hex
    (folder / f"{document_id}.pdf").write_bytes(content)
    return {"id": document_id, "size": len(content)}
```
Tên file kiểu `../../etc/passwd` có thể ghi ra ngoài thư mục. Tự đặt tên bằng uuid là hết lo.

**Tự thử:** thêm `GET /companies/{id}/documents`. Bạn sẽ thấy cần chỗ lưu danh sách tài liệu, đó là lý do chặng sau có Postgres.

## 2 | Đăng nhập, phân trang và test
### Token
Đăng nhập xong, server đưa một vòng tay có chữ ký. Mỗi lần gọi, bạn chìa vòng tay ra.
```python file=kyb/auth.py
import os
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

bearer = HTTPBearer(auto_error=False)
LEVEL = {"viewer": 0, "analyst": 1, "reviewer": 2}


@dataclass(frozen=True)
class User:
    name: str
    role: str


def secret() -> str:
    return os.environ["JWT_SECRET"]  # thiếu thì hỏng ngay, tốt hơn dùng mặc định


def make_token(user: User, minutes: int = 15) -> str:
    claims = {
        "sub": user.name,
        "role": user.role,
        "exp": datetime.now(UTC) + timedelta(minutes=minutes),
    }
    return jwt.encode(claims, secret(), algorithm="HS256")


def current_user(
    cred: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    if cred is None:
        raise HTTPException(401, "chưa đăng nhập")
    try:
        claims = jwt.decode(
            cred.credentials,
            secret(),
            algorithms=["HS256"],
            options={"require": ["exp", "sub"]},
        )
    except jwt.InvalidTokenError:
        raise HTTPException(401, "token không hợp lệ hoặc hết hạn") from None
    return User(claims["sub"], claims.get("role", "viewer"))


def require(role: str) -> Callable[..., User]:
    def check(user: Annotated[User, Depends(current_user)]) -> User:
        if LEVEL.get(user.role, -1) < LEVEL[role]:
            raise HTTPException(403, "không đủ quyền")
        return user

    return check
```
Luôn ghi rõ `algorithms=["HS256"]` khi giải mã. Nếu để token tự khai thuật toán, kẻ xấu có thể lợi dụng.

Bản này dùng khi học. Với khách doanh nghiệp, việc đăng nhập giao cho SSO của họ (chặng 11).

### Phân trang bằng con trỏ
Trang 2 kiểu "bỏ qua 20 dòng" giống đánh dấu sách bằng số trang: ai chèn thêm trang là lệch. Con trỏ giống kẹp giấy vào đúng dòng cuối đã đọc. Code ở trên lấy dư một dòng (`limit + 1`) để biết còn trang sau hay không.

### Test cả API
```python file=tests/test_api.py
import pytest
from fastapi.testclient import TestClient

from kyb.auth import User, make_token
from kyb.deps import get_store
from kyb.documents import upload_dir
from kyb.main import app
from kyb.store import MemoryStore


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "chi-dung-khi-test-0123456789-abcdef")
    store = MemoryStore()
    app.dependency_overrides[get_store] = lambda: store
    app.dependency_overrides[upload_dir] = lambda: tmp_path
    yield TestClient(app)
    app.dependency_overrides.clear()


def auth(role="analyst"):
    return {"Authorization": f"Bearer {make_token(User('lan', role))}"}


def add(client, code, name="A"):
    return client.post("/companies", json={"name": name, "tax_code": code}, headers=auth())


def test_must_login(client):
    assert client.get("/companies").status_code == 401


def test_expired_token(client):
    token = make_token(User("lan", "analyst"), minutes=-1)
    res = client.get("/companies", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 401


def test_create_then_duplicate(client):
    assert add(client, "0312345678", "  A  ").json()["name"] == "A"
    assert add(client, "0312345678").status_code == 409


def test_bad_tax_code(client):
    assert add(client, "12").status_code == 422


def test_pages_do_not_skip(client):
    for i in range(3):
        add(client, f"031234567{i}")
    first = client.get("/companies?limit=2", headers=auth()).json()
    assert [c["id"] for c in first["data"]] == [1, 2]
    cursor = first["next_cursor"]
    second = client.get(f"/companies?limit=2&after_id={cursor}", headers=auth()).json()
    assert [c["id"] for c in second["data"]] == [3]
    assert second["next_cursor"] is None


def test_only_reviewer_decides(client):
    add(client, "0312345678")
    url, body = "/companies/1/status", {"status": "approved"}
    assert client.post(url, json=body, headers=auth()).status_code == 403
    assert client.post(url, json=body, headers=auth("reviewer")).json()["status"] == "approved"


def test_upload(client):
    add(client, "0312345678")
    url = "/companies/1/documents"
    ok = client.post(url, files={"file": ("../a.pdf", b"%PDF-1.7 abc")}, headers=auth())
    bad = client.post(url, files={"file": ("a.pdf", b"hello")}, headers=auth())
    assert (ok.status_code, bad.status_code) == (201, 415)
```
Fixture là phần chuẩn bị trước mỗi test, dòng sau `yield` là phần dọn dẹp.

**Tự thử:** xoá dòng kiểm quyền `require("reviewer")` rồi chạy test. Có đúng một test đỏ không? Nếu không có test nào đỏ khi bỏ phần bảo vệ, test đó vô dụng.

## 3 | Hai môn OMSCS mà không đuối
Coi mỗi tuần như ba lô chỉ đựng được chừng đó sách. Công việc chính và hai môn học đã chiếm gần đầy, nên lộ trình nghề chỉ còn khoảng 4 giờ mỗi tuần tới đầu tháng 5.

### Đăng ký
1. Xem time ticket, đăng ký **CS 6603** và **CS 7646** đúng giờ mở. Môn nào đầy thì vào danh sách chờ.
2. Kiểm tra Degree Works đã hiện chuyên ngành Artificial Intelligence.
3. Hỏi cố vấn: ba môn còn lại đã đủ để tốt nghiệp chưa, và hạn nộp đơn tốt nghiệp Summer 2027 là ngày nào.

### Xếp lịch ngay tuần đầu
- Đọc giáo trình hai môn, chép **mọi** hạn nộp và ngày thi vào một lịch chung.
- Đánh dấu tuần nào hai môn cùng có bài lớn. Tuần đó nghỉ lộ trình nghề hoàn toàn.
- Làm bài của CS 7646 sớm vài ngày. Môn này có nhiều bài code, dễ tốn giờ hơn bạn đoán.

**Quy tắc tự cứu:** hai tuần liền không đủ giờ thì bỏ việc "nếu còn giờ". Vẫn thiếu thì dừng lộ trình nghề và giữ môn học. Dời ngày bắt đầu là sửa kế hoạch, không phải thất bại.

**Tự thử:** mở lịch chung, chỉ ra ba tuần nặng nhất của kỳ. Chưa chỉ được thì bạn chưa chép đủ hạn nộp.

## 4 | Việc nền
Gọi món xong bạn nhận số bàn, không đứng ở bếp chờ. API cũng vậy: nhận file, trả lời ngay, xử lý sau.
```python
from fastapi import BackgroundTasks

@app.post("/reports")
def make_report(tasks: BackgroundTasks) -> dict:
    tasks.add_task(build_report, company_id=1)
    return {"status": "đang làm"}
```
`BackgroundTasks` chạy ngay trong tiến trình web. Server khởi động lại giữa chừng là **mất việc**.

- Mất cũng không sao (gửi email thống kê nội bộ): dùng được.
- Mất là có chuyện (xử lý hồ sơ khách): cần hàng đợi lưu trong database, sẽ làm ở chặng 4.

**Tự thử:** cho việc nền `time.sleep(10)`, gọi API, rồi tắt server ở giây thứ 3. Việc có xong không?
