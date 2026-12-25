# Chặng 4

## 0 | Pipeline nhập dữ liệu không sợ đứt
Chuyển nhà mà xe hỏng giữa đường. Chuyến sau bạn chỉ chở thùng còn thiếu, và không mang hai lần cùng một thùng.

Ba tính chất cần có: **thử lại** khi lỗi tạm, **chạy lại** không tạo trùng, **đi tiếp** từ chỗ đứt.

### Thử lại
```python file=kyb/retry.py
import asyncio
import random
from collections.abc import Awaitable, Callable

import httpx

RETRY = {429, 502, 503, 504}


async def get_json(
    client: httpx.AsyncClient,
    url: str,
    params: dict | None = None,
    tries: int = 4,
    sleep: Callable[[float], Awaitable[None]] = asyncio.sleep,
) -> dict:
    for attempt in range(tries):
        last = attempt == tries - 1
        wait = random.uniform(0, 2**attempt)
        try:
            res = await client.get(url, params=params)
        except httpx.TransportError:
            if last:
                raise
        else:
            if res.status_code not in RETRY or last:
                res.raise_for_status()
                return res.json()
            after = res.headers.get("Retry-After", "")
            wait = float(after) if after.isdigit() else wait
        await sleep(wait)
    raise AssertionError("không bao giờ tới đây")
```

### Nhập và nhớ chỗ đang đọc
```sql file=migrations/002_ingest.sql
CREATE TABLE sync_state (
    source text PRIMARY KEY,
    cursor text NOT NULL
);

CREATE TABLE events (
    event_id    text PRIMARY KEY,
    kind        text NOT NULL,
    payload     jsonb NOT NULL,
    status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done', 'dead')),
    attempts    int NOT NULL DEFAULT 0,
    last_error  text,
    received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON events (received_at) WHERE status = 'new';
```
```python file=kyb/ingest.py
import httpx
from psycopg import Connection
from pydantic import ValidationError

from kyb.retry import get_json
from kyb.schemas import CompanyIn

UPSERT = """
INSERT INTO companies (name, tax_code) VALUES (%s, %s)
ON CONFLICT (tax_code) DO UPDATE SET name = EXCLUDED.name
WHERE companies.name IS DISTINCT FROM EXCLUDED.name
"""


async def sync(conn: Connection, client: httpx.AsyncClient, source: str = "registry") -> dict:
    row = conn.execute("SELECT cursor FROM sync_state WHERE source = %s", [source]).fetchone()
    cursor = row[0] if row else ""
    stats = {"changed": 0, "bad": []}
    while True:
        page = await get_json(client, "/companies", {"cursor": cursor})
        with conn.transaction():  # dữ liệu và con trỏ cùng được lưu, hoặc cùng không
            for item in page["data"]:
                try:
                    data = CompanyIn(name=item.get("name"), tax_code=item.get("tax_code"))
                except ValidationError as err:
                    stats["bad"].append((item.get("tax_code"), err.error_count()))
                    continue
                stats["changed"] += conn.execute(UPSERT, [data.name, data.tax_code]).rowcount
            if page["next_cursor"]:
                cursor = page["next_cursor"]
                conn.execute(
                    "INSERT INTO sync_state VALUES (%s, %s)"
                    " ON CONFLICT (source) DO UPDATE SET cursor = EXCLUDED.cursor",
                    [source, cursor],
                )
        if not page["next_cursor"]:
            return stats
```
Điểm hay nhất là chỗ lưu con trỏ **cùng transaction** với dữ liệu. Nếu tách ra, đứt ở giữa hai bước sẽ mất hoặc lặp một trang.

`httpx.MockTransport` cho phép giả server mà không cần mạng:
```python file=tests/test_ingest.py
import asyncio

import httpx
import pytest

from kyb.ingest import sync
from kyb.retry import get_json

PAGES = {
    "": {"data": [{"name": "A", "tax_code": "0000000001"}], "next_cursor": "p2"},
    "p2": {
        "data": [{"name": "B", "tax_code": "0000000002"}, {"name": "", "tax_code": "x"}],
        "next_cursor": None,
    },
}


def client(handler):
    return httpx.AsyncClient(transport=httpx.MockTransport(handler), base_url="http://test")


async def no_sleep(_):
    return None


def test_retry_then_ok():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(503) if len(calls) < 3 else httpx.Response(200, json={"ok": True})

    assert asyncio.run(get_json(client(handler), "/", sleep=no_sleep)) == {"ok": True}
    assert len(calls) == 3


def test_bad_request_is_not_retried():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(400)

    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(get_json(client(handler), "/", sleep=no_sleep))
    assert len(calls) == 1


def test_run_twice_changes_nothing(conn):
    def handler(request):
        return httpx.Response(200, json=PAGES[request.url.params["cursor"]])

    first = asyncio.run(sync(conn, client(handler)))
    second = asyncio.run(sync(conn, client(handler)))
    assert (first["changed"], len(first["bad"])) == (2, 1)
    assert second["changed"] == 0
    assert conn.execute("SELECT count(*) FROM companies").fetchone() == (2,)


def test_resume_after_crash(conn):
    seen = []

    def broken(request):
        cursor = request.url.params["cursor"]
        seen.append(cursor)
        return httpx.Response(200, json=PAGES[""]) if cursor == "" else httpx.Response(400)

    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(sync(conn, client(broken)))

    def fixed(request):
        seen.append(request.url.params["cursor"])
        return httpx.Response(200, json=PAGES[request.url.params["cursor"]])

    asyncio.run(sync(conn, client(fixed)))
    assert seen == ["", "p2", "p2"]  # không đọc lại trang đầu
```

### Đọc PDF
```python
from pypdf import PdfReader
pages = [p.extract_text() or "" for p in PdfReader("a.pdf").pages]
```
Trang nào ra chuỗi rỗng thường là ảnh quét. Ghi lại để chặng 6 cho mô hình đọc ảnh, đừng coi là trang trắng.

**Tự thử:** cho server giả trả 429 kèm `Retry-After: 7`. Viết test chứng minh code chờ đúng 7 giây.

## 1 | Webhook và hàng đợi trong Postgres
Người đưa thư bấm chuông. Bạn ký nhận trong 1 giây, bỏ thư vào hộp, tối mới đọc.
```python file=kyb/webhooks.py
import hashlib
import hmac
import json

from psycopg import Connection
from psycopg.types.json import Jsonb


class BadSignature(Exception): ...


def sign(secret: bytes, body: bytes) -> str:
    return hmac.new(secret, body, hashlib.sha256).hexdigest()


def receive(conn: Connection, secret: bytes, body: bytes, signature: str) -> bool:
    """Trả True nếu là sự kiện mới, False nếu đã nhận rồi."""
    # ký trên đúng các byte nhận được, trước khi đọc JSON
    if not hmac.compare_digest(sign(secret, body).encode(), signature.encode()):
        raise BadSignature
    event = json.loads(body)
    cur = conn.execute(
        "INSERT INTO events (event_id, kind, payload) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
        [event["id"], event["kind"], Jsonb(event)],
    )
    return cur.rowcount == 1
```
`compare_digest` so sánh với thời gian không đổi, để kẻ xấu không đoán dần từng ký tự nhờ đo thời gian. Bên gửi thật thường kèm cả mốc thời gian trong chữ ký để chống gửi lại sự kiện cũ, hãy đọc tài liệu của họ.

### Worker
```python file=kyb/worker.py
from collections.abc import Callable

from psycopg import Connection

MAX_ATTEMPTS = 3
CLAIM = """
SELECT event_id, payload FROM events
WHERE status = 'new'
ORDER BY attempts, received_at
LIMIT 1
FOR UPDATE SKIP LOCKED
"""


def work_once(conn: Connection, handle: Callable[[Connection, dict], None]) -> bool:
    """Xử lý một sự kiện. Trả False khi hàng đợi trống."""
    with conn.transaction():
        row = conn.execute(CLAIM).fetchone()
        if row is None:
            return False
        event_id, payload = row
        try:
            with conn.transaction():  # điểm lưu: handle lỗi thì chỉ phần này bị huỷ
                handle(conn, payload)
            conn.execute("UPDATE events SET status = 'done' WHERE event_id = %s", [event_id])
        except Exception as err:
            conn.execute(
                "UPDATE events SET attempts = attempts + 1, last_error = %s,"
                " status = CASE WHEN attempts + 1 >= %s THEN 'dead' ELSE 'new' END"
                " WHERE event_id = %s",
                [str(err), MAX_ATTEMPTS, event_id],
            )
    return True
```
- `FOR UPDATE` là "tôi đang cầm món này". `SKIP LOCKED` là "món ai đang cầm thì bỏ qua, lấy món khác". Nhờ vậy chạy 5 worker cùng lúc không giẫm chân nhau.
- Thư hỏng ba lần thì vào ngăn `dead` để người xem, không chặn thư khác.

```python file=tests/test_events.py
import json

import pytest

from kyb.webhooks import BadSignature, receive, sign
from kyb.worker import work_once

KEY = b"khoa-test"


def send(conn, event_id):
    body = json.dumps({"id": event_id, "kind": "company.updated"}).encode()
    return receive(conn, KEY, body, sign(KEY, body))


def test_same_event_once(conn):
    assert send(conn, "e1") is True
    assert send(conn, "e1") is False


def test_bad_signature(conn):
    with pytest.raises(BadSignature):
        receive(conn, KEY, b"{}", "sai")


def test_done_after_work(conn):
    send(conn, "e1")
    seen = []
    assert work_once(conn, lambda c, e: seen.append(e["id"])) is True
    assert work_once(conn, lambda c, e: seen.append(e["id"])) is False
    assert seen == ["e1"]


def test_three_failures_goes_dead(conn):
    send(conn, "e1")

    def boom(c, e):
        raise RuntimeError("hỏng")

    while work_once(conn, boom):
        pass
    assert conn.execute("SELECT status, attempts, last_error FROM events").fetchone() == (
        "dead",
        3,
        "hỏng",
    )
```
**Lưu ý:** worker giữ transaction trong lúc xử lý. Việc ngắn thì ổn. Gọi LLM mất 30 giây thì nên đánh dấu "đang làm" kèm hạn giờ, rồi xử lý ngoài transaction.

**Tự thử:** thêm endpoint `POST /webhooks/registry` dùng `await request.body()` để lấy đúng byte gốc.

## 2 | Rate limiter: bài phỏng vấn kinh điển
Lời giải đầy đủ nằm ở phần Bài tập phía dưới. Bài này chỉ cách **nói** khi làm trước mặt người phỏng vấn.

1. **Hỏi (2 phút).** Giới hạn theo người dùng hay theo IP? Đếm chính xác hay gần đúng được? Một server hay nhiều? Vượt thì trả lỗi hay xếp hàng?
2. **Nói phương án (3 phút).** "Có đếm theo phút tròn, cửa sổ trượt và token bucket. Em chọn cửa sổ trượt vì chính xác và dễ hiểu, đổi lại tốn bộ nhớ theo số lần gọi."
3. **Viết (15 phút).** Truyền `now` vào hàm để test không phải chờ.
4. **Tự test (5 phút).** Đúng hạn mức, vượt một lần, hết hạn đúng biên, hai người khác nhau.
5. **Mở rộng (5 phút).** Nhiều server thì đếm ở Redis, dùng thao tác nguyên tử.

Token bucket cũng nên biết, vì nó cho phép gọi dồn một lúc rồi nghỉ:
```python file=kyb/limiter.py
from dataclasses import dataclass


@dataclass
class TokenBucket:
    capacity: float  # xô chứa tối đa bao nhiêu
    rate: float  # mỗi giây nhỏ thêm bao nhiêu
    tokens: float
    updated: float

    @classmethod
    def full(cls, capacity: float, rate: float, now: float) -> "TokenBucket":
        return cls(capacity, rate, capacity, now)

    def allow(self, now: float) -> bool:
        passed = max(0.0, now - self.updated)
        self.tokens = min(self.capacity, self.tokens + passed * self.rate)
        self.updated = now
        if self.tokens < 1:
            return False
        self.tokens -= 1
        return True
```
```python file=tests/test_limiter.py
from kyb.limiter import TokenBucket


def test_burst_then_refill():
    b = TokenBucket.full(capacity=2, rate=1, now=0)
    assert [b.allow(0), b.allow(0), b.allow(0)] == [True, True, False]
    assert b.allow(0.5) is False
    assert b.allow(1.0) is True
```
Hình dung một cái xô có vòi nhỏ giọt. Mỗi lần gọi múc một gáo. Xô đầy thì múc dồn được, cạn thì phải chờ.

**Tự thử:** bật ghi âm, làm lại từ đầu trong 30 phút, vừa viết vừa nói. Nghe lại xem có đoạn nào im quá 30 giây.

## 3 | Hỏi chuyện người đang làm việc thủ công
Mục tiêu: tìm một việc lặp lại, tốn giờ, có người thật sự khó chịu.

### Mở đầu
> "Em đang tìm hiểu xem các chị xử lý giấy tờ thế nào. Em không bán gì cả. Chị kể em nghe lần gần nhất chị nhập một hoá đơn, từ lúc nhận tới lúc xong được không?"

### Một đoạn hội thoại mẫu
- **Chị:** "Thì nhận qua Zalo, rồi gõ vào phần mềm."
- **Bạn:** "Lần gần nhất là hôm nào ạ? Hôm đó có gì khó không?"
- **Chị:** "Sáng nay. Ảnh mờ, phải gọi lại cho bên bán hỏi mã số thuế."
- **Bạn:** "Việc gọi lại như vậy một tuần mấy lần?"
- **Chị:** "Chắc chục lần, mệt nhất khoản đó."

Để ý: bạn tưởng khó khăn là gõ phím. Thật ra là **ảnh mờ và phải gọi lại**. Nếu bạn khoe "AI tự nhập liệu" ngay câu đầu, bạn không bao giờ nghe được điều này.

### Ghi lại sau 10 phút
| Mục | Ví dụ |
|---|---|
| Việc | nhập hoá đơn mua hàng |
| Tần suất | 40 cái mỗi tuần |
| Thời gian | 15–20 phút mỗi cái |
| Đau nhất | ảnh mờ, phải gọi lại |
| Đang chữa cháy bằng | nhóm Zalo riêng để hỏi |
| Câu nguyên văn | "mệt nhất khoản đó" |

**Tự thử:** trong buổi hỏi, đếm số lần bạn nhắc tới "AI". Mục tiêu là 0.

## 4 | OAuth 2 trong một bài
Bạn muốn ứng dụng in ảnh lấy ảnh từ kho của bạn. Bạn không đưa mật khẩu. Bạn dẫn nó tới quầy, quầy hỏi bạn "cho nó xem album này nhé?", rồi phát cho nó một thẻ chỉ mở được album đó.

1. Ứng dụng chuyển bạn sang trang đồng ý, kèm `client_id`, `redirect_uri`, `scope`, `state` và mã thử thách PKCE.
2. Bạn đồng ý. Trang đó đưa bạn về `redirect_uri?code=...&state=...`.
3. Server so `state` với giá trị đã lưu. Khác thì dừng.
4. Server đổi `code` lấy `access_token`, gửi kèm chuỗi gốc của PKCE.
5. Gọi API với `Authorization: Bearer ...`. Hết hạn thì dùng `refresh_token` xin thẻ mới.

**Hai chi tiết hay bị hỏi:** `state` chống việc kẻ xấu gắn tài khoản của họ vào phiên của bạn. PKCE khiến người trộm được `code` cũng không đổi được token.

Nếu là máy nói chuyện với máy, không có người dùng, thì dùng luồng `client_credentials`, bỏ qua bước 1–3.

**Tự thử:** tạo một OAuth App trên GitHub, làm đủ 5 bước với `httpx`, in ra tên tài khoản của bạn.
