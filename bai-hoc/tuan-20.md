# Chặng 20

## 0 | Đóng vai với ba vị khách khó
Tập đánh trống trước gương không bằng có người ngồi nghe. Nhờ bạn bè, hoặc nhờ AI đóng vai khách.

### Prompt để AI đóng vai
> You are Dana, operations director. You paid for an AI agent that gave your biggest client an outdated price yesterday. You are angry and short on time. Interrupt me if I ramble. Do not accept vague promises. After ten minutes, stop and score me from 1 to 5 on: owning the problem, clarity, concrete next step, and not promising what I can't control.

### Tình huống 1: agent trả lời sai
**Thứ tự:** nhận lỗi → điều đã biết → điều đang làm → khi nào báo lại → hỏi một câu.
> "You're right, and I'm sorry it reached your client. One answer used last year's price list. As of this morning, pricing questions go to a person first. I'll send you the full cause by five. What exactly did your client see, so we can correct it with them?"

### Tình huống 2: đòi thêm việc, giữ nguyên hạn
> "I can see why you want it for the board meeting. I can't add all three by the 15th and keep the quality you saw. Two options: we do the export, which is what the board will look at, and move the rest to the 30th. Or we keep the plan and I prepare a mock-up of the other two. Which helps you more in that room?"

### Tình huống 3: nghi ngờ hiệu quả
> "That's a fair question. In four weeks it handled 210 files and saved about 31 hours. It also cost [amount]. If volume stays this low, it pays back in about a year, and I wouldn't call that a strong case. It becomes one if you add the second office."

Số trong lời thoại là ví dụ. Dám nói "chưa phải lý do mạnh" khiến câu sau đáng tin hơn hẳn.

### Từ nên tránh và nên dùng
| Tránh | Dùng |
|---|---|
| "To be honest..." | nói thẳng luôn |
| "The AI hallucinated" | "It gave a wrong answer" |
| "We'll look into it" | "I'll write to you by five" |
| "Unfortunately, our policy..." | "I can't do X. I can do Y or Z." |

**Tự thử:** sau mỗi buổi, viết lại câu tệ nhất bạn đã nói thành câu tốt hơn. Lần sau dùng đúng câu đó.

## 1 | Nộp 6 đơn, bắt đầu với hạng A
Giờ bạn đã nói trôi hơn, mở các công ty hạng A.

Mỗi đơn hạng A thêm 20 phút tìm hiểu:
1. Họ bán gì, cho ai? Đọc một câu chuyện khách hàng trên trang của họ.
2. Khách của họ thường vướng gì khi triển khai? Đoán hai điều.
3. Viết một câu trong thư nối kinh nghiệm của bạn với một trong hai điều đó.

> "Your case study with the clinic mentions staff double-checking every answer. I ran into the same thing in my pilot, and showing the source line next to each value fixed most of it."

Câu này không ai chép được, vì nó cần đọc và cần đã làm thật.

**Tự thử:** dùng sản phẩm của họ 15 phút nếu có bản thử. Ghi một điều hay và một điều bạn sẽ hỏi.

## 2 | Hai đề decomposition, lần này có người ngắt lời
Người phỏng vấn thật sẽ đổi đề giữa chừng để xem bạn phản ứng.

### Đề: "Nhà máy muốn dự đoán máy hỏng nhưng dữ liệu nằm trên giấy."
**Hỏi:** hỏng một máy thiệt hại bao nhiêu? Bao nhiêu máy, máy nào hay hỏng? Sổ giấy ghi gì, từ năm nào? Thợ già nhất đoán máy sắp hỏng bằng dấu hiệu gì?

**Chia:** ghi lại được → biết nguyên nhân thường gặp → cảnh báo sớm → dự đoán.

**Lát cắt đầu:** không dự đoán gì cả. Đổi sổ giấy của **một** dây chuyền thành phiếu trên điện thoại với 5 ô. Sau 6 tuần mới có dữ liệu để biết cần gì.

**Đo:** số giờ dừng máy ngoài kế hoạch.

### Bị ngắt lời, đáp thế nào
- *"Giám đốc muốn có AI trong 2 tuần."* → "Trong 2 tuần em cho anh ấy thấy ba máy hỏng nhiều nhất và lý do, lấy từ sổ cũ. Có thể chụp sổ cho mô hình đọc giúp. Đó là phần AI, và nó trả lời câu hỏi anh ấy quan tâm."
- *"Thợ không chịu nhập liệu."* → "Vậy phiếu phải nhanh hơn viết sổ. Em sẽ đứng cạnh một ca trực để xem. Nếu vẫn chậm hơn thì thiết kế sai, không phải thợ sai."
- *"Giả sử đã có cảm biến rung."* → "Vậy em đổi thứ tự: so dữ liệu rung với các lần hỏng đã biết trước khi mua gì thêm."

Đổi hướng mà giữ được khung là điều họ muốn thấy.

**Tự thử:** nhờ bạn ngắt lời đúng ba lần. Sau mỗi lần, nhắc lại mục tiêu một câu rồi mới đi tiếp.

## 3 | Thiết kế agent có người duyệt
Đề: "Agent xử lý hồ sơ, có người duyệt, phải kiểm toán được sau 5 năm."

### Các mảnh
1. **Trạng thái nằm trong database**, không nằm trong bộ nhớ của agent: `mới → đang xử lý → chờ người → đã quyết`. Máy sập vẫn chạy tiếp được.
2. **Hàng đợi** với khoá theo hồ sơ, để hai worker không làm cùng một cái.
3. **Agent chỉ đọc và đề xuất.** Quyết định do luật và người.
4. **Màn hình duyệt** có bằng chứng.
5. **Nhật ký chỉ thêm.**

### Sau 5 năm phải trả lời được gì
"Vì sao hồ sơ này được duyệt ngày hôm đó?" Vậy phải lưu: bản tài liệu đã đọc (kèm mã băm), phiên bản mô hình và prompt, kết quả từng tool, luật nào đã áp dụng, ai duyệt, lý do.

Chạy lại mô hình sau 5 năm sẽ **không** cho kết quả y hệt, có khi mô hình đó không còn. Vì thế lưu **đầu ra**, đừng trông vào việc chạy lại.

### Hai mâu thuẫn cần nói ra
- Giữ 5 năm để kiểm toán, nhưng người dùng có quyền xin xoá dữ liệu. Hỏi pháp lý, tách phần phải giữ khỏi phần xoá được.
- Càng nhiều người duyệt càng an toàn, nhưng người mệt sẽ bấm bừa. Giới hạn số hồ sơ mỗi người, và cài vài hồ sơ đã biết đáp án để kiểm.

**Tự thử:** trả lời "người duyệt nghỉ ốm một tuần thì sao?". Gợi ý: hạn xử lý, tự chuyển người khác, cảnh báo khi hàng chờ dài.

## 4 | Ba bài code thực dụng
1. **Chia tiền không lẻ** (15 phút): chia 100 đồng cho 3 người theo tỉ lệ, tổng phải đúng 100.
2. **So hai bản dữ liệu** (20 phút): bản hôm qua và hôm nay, trả cái thêm, xoá, đổi.
3. **Chống báo trùng** (20 phút): cùng một cảnh báo trong 60 giây chỉ gửi một lần.

```python file=practice/week20.py
from collections.abc import Iterable, Iterator


def allocate(total: int, weights: list[int]) -> list[int]:
    if total < 0 or not weights or min(weights) < 0 or sum(weights) == 0:
        raise ValueError("cần tổng không âm và ít nhất một tỉ lệ dương")
    whole = sum(weights)
    shares = [total * w // whole for w in weights]
    # phần dư chia từng đồng cho người bị làm tròn xuống nhiều nhất
    order = sorted(range(len(weights)), key=lambda i: -(total * weights[i] % whole))
    for i in order[: total - sum(shares)]:
        shares[i] += 1
    return shares


def diff(old: dict[str, dict], new: dict[str, dict]) -> dict[str, list[str]]:
    return {
        "added": sorted(new.keys() - old.keys()),
        "removed": sorted(old.keys() - new.keys()),
        "changed": sorted(k for k in old.keys() & new.keys() if old[k] != new[k]),
    }


def dedupe(events: Iterable[tuple[float, str]], window: float) -> Iterator[tuple[float, str]]:
    sent: dict[str, float] = {}
    for at, key in events:
        if key not in sent or at - sent[key] >= window:
            sent[key] = at
            yield at, key
```
```python file=tests/test_week20.py
import pytest

from practice.week20 import allocate, dedupe, diff


def test_allocate():
    assert allocate(100, [1, 1, 1]) == [34, 33, 33]
    assert allocate(10, [0, 1]) == [0, 10]
    assert sum(allocate(9_999_999, [3, 5, 7, 11])) == 9_999_999
    with pytest.raises(ValueError):
        allocate(1, [0, 0])


def test_diff():
    old = {"a": {"x": 1}, "b": {"x": 1}}
    new = {"b": {"x": 2}, "c": {"x": 1}}
    assert diff(old, new) == {"added": ["c"], "removed": ["a"], "changed": ["b"]}


def test_dedupe():
    events = [(0, "a"), (30, "a"), (40, "b"), (60, "a")]
    assert list(dedupe(events, 60)) == [(0, "a"), (40, "b"), (60, "a")]
```
**Hỏi trước khi làm bài 3:** 60 giây tính từ lần **gửi** cuối hay lần **xảy ra** cuối? Nếu tính từ lần xảy ra, một lỗi lặp mỗi 30 giây sẽ chỉ báo đúng một lần rồi im mãi. Câu hỏi này đáng giá hơn đoạn code.
