# Chặng 21

## 0 | Làm take-home 5 giờ
Đề luyện: "Xây trợ lý trả lời câu hỏi từ 30 trang tài liệu quy trình. Nộp code và README."

### Bấm giờ thật
| Giờ | Việc | Có gì khi hết giờ |
|---|---|---|
| 0:00–0:30 | Đọc tài liệu, viết 5 giả định | `NOTES.md` |
| 0:30–2:00 | Chạy trọn luồng với cách đơn giản nhất | trả lời được 1 câu có trích dẫn |
| 2:00–3:15 | 20 câu hỏi, đo, đọc lỗi | bảng điểm lần 1 |
| 3:15–4:00 | Sửa một nhóm lỗi, đo lại | bảng điểm lần 2 |
| 4:00–4:30 | Câu ngoài tài liệu, tài liệu có bẫy | 5 ca từ chối |
| 4:30–5:00 | README, chạy thử trên thư mục sạch | nộp |

Dùng lại code của mình được không? Đọc kỹ đề. Được thì ghi rõ phần nào có sẵn. Có quy định về dùng AI thì làm đúng, và nói rõ bạn đã dùng thế nào.

### README mẫu
```text
# Process assistant
Answers questions from 30 pages of process docs, with the source line for each answer.

Run:  uv sync && export ANTHROPIC_API_KEY=... && uv run python -m app
Test: uv run pytest && uv run python -m evals

Results on 20 questions
                 v1     v2
  answered well  13/15  14/15
  refused well    3/5    5/5

Decisions
- Keyword search only. With 30 pages it found the right page for 15/15 questions,
  so embeddings would add a dependency and no accuracy.
- Quotes are checked in code. An answer without a real quote is not shown.

Known limits
- One question about overlapping approvals is still wrong (evals/case-11).
- 20 questions, written by me. I would replace them with real ones first.

With one more week
1. Collect 50 real questions  2. Expired documents  3. Access control
```
Mục "Decisions" có một quyết định **không làm**. Nó cho thấy bạn đo trước khi thêm.

**Tự thử:** nhờ người khác chạy theo README trên máy của họ. Kẹt ở bước nào là lỗi của bạn.

## 1 | Trình bày bài làm trong 30 phút
### Chia giờ
- 3 phút: vấn đề và kết quả, một hình.
- 7 phút: demo. Một câu đúng, một câu từ chối, một câu **vẫn sai**.
- 5 phút: hai quyết định và cái giá của chúng.
- 15 phút: hỏi đáp.

### Câu xoáy hay gặp và cách đáp
- **"Why not a vector database?"** "Keyword search found the right page every time on this set. I'd add embeddings when real questions use different words from the docs. I'd know from recall."
- **"How does this work for ten thousand documents?"** "Search changes, the answer check doesn't. I'd add embeddings and a permission filter, and measure recall again."
- **"What would break first in production?"** "Documents going out of date. Nothing in this version knows which rule is current."
- **"Why is this one wrong?"** Mở trace của ca đó, chỉ đúng bước hỏng. Đây là lúc ghi điểm mạnh nhất.

### Khi không biết
> "I haven't measured that. My guess is X, and I'd check by doing Y."

**Tự thử:** nhờ một người hỏi "why" năm lần liền về cùng một quyết định.

## 2 | Nộp 6 đơn và nhắc lại đơn cũ
Tới đây bạn có khoảng 23 đơn. Dành 20 phút xem lại bảng.

| Tình trạng | Làm |
|---|---|
| Quá 7 ngày làm việc, im lặng | nhắc một lần, kèm link case study |
| Đã nhắc, vẫn im | đóng lại, không nhắc nữa |
| Bị từ chối trước khi phỏng vấn | không hỏi lý do, đổi cách nộp |
| Bị từ chối sau phỏng vấn | xin một góp ý cụ thể |

### Xin góp ý
> "Thank you for letting me know. If you have a minute: was there one thing in the case round that would have changed the decision? I'm working on that part."

Hỏi một điều, về một vòng. Hỏi rộng thì chỉ nhận lại câu khách sáo.

**Tự thử:** nếu 23 đơn mà chưa có 2 lời mời nào, đọc trước bài của chặng 24 ngay hôm nay.

## 3 | Hai bài code có bấm giờ
1. **Bộ luật đơn giản** (30 phút): luật viết bằng dữ liệu, ví dụ `{"field": "amount", "op": "gt", "value": 100}`, ghép bằng `all` và `any`.
2. **Chia việc theo nhóm** (20 phút): chạy hàm bất đồng bộ cho 100 phần tử, tối đa 5 cái cùng lúc, giữ thứ tự, một cái lỗi không làm hỏng cái khác.

```python file=practice/week21.py
import asyncio
import operator
from collections.abc import Awaitable, Callable, Iterable

OPS = {"gt": operator.gt, "lt": operator.lt, "eq": operator.eq, "in": lambda a, b: a in b}


def matches(rule: dict, record: dict) -> bool:
    if "all" in rule:
        return all(matches(r, record) for r in rule["all"])
    if "any" in rule:
        return any(matches(r, record) for r in rule["any"])
    if rule["op"] not in OPS:
        raise ValueError(f"không hiểu phép {rule['op']!r}")
    if rule["field"] not in record:
        return False
    return OPS[rule["op"]](record[rule["field"]], rule["value"])


async def run_limited[T, R](
    items: Iterable[T], fn: Callable[[T], Awaitable[R]], limit: int
) -> list[R | BaseException]:
    gate = asyncio.Semaphore(limit)

    async def one(item: T) -> R:
        async with gate:
            return await fn(item)

    return await asyncio.gather(*(one(i) for i in items), return_exceptions=True)
```
```python file=tests/test_week21.py
import asyncio

import pytest

from practice.week21 import matches, run_limited


def test_rules():
    rule = {
        "all": [
            {"field": "amount", "op": "gt", "value": 100},
            {
                "any": [
                    {"field": "country", "op": "eq", "value": "VN"},
                    {"field": "vip", "op": "eq", "value": True},
                ]
            },
        ]
    }
    assert matches(rule, {"amount": 200, "country": "VN"})
    assert not matches(rule, {"amount": 200, "country": "SG"})
    assert not matches(rule, {"country": "VN"})
    with pytest.raises(ValueError):
        matches({"field": "a", "op": "eval", "value": 1}, {"a": 1})


def test_limited():
    running, peak = 0, 0

    async def work(i):
        nonlocal running, peak
        running += 1
        peak = max(peak, running)
        await asyncio.sleep(0.001)
        running -= 1
        if i == 3:
            raise RuntimeError("hỏng")
        return i * 2

    got = asyncio.run(run_limited(range(10), work, 5))
    assert peak == 5
    assert (got[0], got[9]) == (0, 18)
    assert isinstance(got[3], RuntimeError)
```
**Câu phải tự hỏi ở bài 1:** thiếu trường thì là "không khớp" hay "báo lỗi"? Với luật rủi ro, thiếu dữ liệu mà coi là không khớp có thể bỏ lọt. Nói ra lựa chọn của mình.
