# Chặng 16

## 0 | Đọc số liệu sử dụng
Camera siêu thị: khách nói thích kệ mới, nhưng camera cho thấy không ai dừng ở đó.

### Năm con số, một câu SQL mỗi con
1. Bao nhiêu người dùng mỗi ngày, trên tổng số được cấp?
2. Bao nhiêu hoá đơn qua công cụ, trên tổng số hoá đơn?
3. Bao nhiêu trường bị sửa tay? Trường nào nhiều nhất?
4. Bao nhiêu lần tải lên rồi bỏ dở?
5. Trung vị và p95 thời gian từ tải lên tới lưu.

```sql
SELECT field, count(*) FILTER (WHERE edited) * 100.0 / count(*) AS pct_edited
FROM extracted_fields
WHERE created_at >= now() - interval '7 days'
GROUP BY field
ORDER BY pct_edited DESC;
```

### Đọc ra hành động
| Thấy | Nghĩa có thể là | Làm |
|---|---|---|
| Ngày đầu 30 lượt, ngày thứ năm 4 lượt | hết tò mò, chưa thành thói quen | gọi hỏi ngay hôm nay |
| Trường "ngày" bị sửa 40% | đọc sai định dạng | sửa luật ngày |
| p95 tới 90 giây | ảnh quá lớn | thu nhỏ ảnh trước khi gửi |

Số liệu nói **cái gì**, người dùng nói **vì sao**. Luôn gọi một cuộc trước khi code.

**Tự thử:** chọn đúng một thay đổi cản trở nhiều nhất. Làm xong, chờ hai ngày, xem con số có nhúc nhích không.

## 1 | Hai đề decomposition có lời giải
Nói thành tiếng 20 phút trước khi đọc lời giải.

### Đề A: "Chuỗi bán lẻ luôn hết hàng cuối tuần dù kho còn."
**Hỏi trước:**
- Hết trên kệ hay hết trong cửa hàng?
- Bao nhiêu cửa hàng, mặt hàng nào, từ bao giờ?
- Ai quyết việc chuyển hàng, bao lâu một lần?
- Số tồn trong hệ thống có đúng thực tế không?

**Chia vấn đề:** hàng đi từ nhà cung cấp → kho tổng → kho cửa hàng → kệ → khách. Hết ở kệ có thể do đứt ở bất kỳ mũi tên nào.

**Giả định, nói to:** "Em giả sử 80 cửa hàng, xe chạy thứ Ba và thứ Sáu, có dữ liệu bán theo giờ."

**Phép thử rẻ nhất:** chọn 5 cửa hàng, 20 mặt hàng. Chiều thứ Bảy cho người đi đếm kệ và kho sau. Có hàng ở kho sau mà kệ trống thì đây là chuyện **xếp kệ**, không phải dự báo.

**Lát cắt đầu tiên:** nếu là xếp kệ, mỗi giờ gửi nhân viên danh sách 10 món vừa bán nhanh. Tính bằng một câu SQL, chưa cần học máy.

**Đo:** phần trăm lượt kiểm thấy kệ trống, so 5 cửa hàng thử với 5 cửa hàng giống vậy. Theo dõi thêm hàng tồn, để không giải bằng cách nhồi hàng.

**Rủi ro:** số tồn sai. Khi đó làm gì phía sau cũng sai theo.

**Điều đổi hướng:** nếu kho sau cũng trống thì quay sang lịch xe và dự báo.

### Đề B: "Đội gian lận có 5.000 cảnh báo mỗi ngày, 95% báo nhầm."
**Hỏi:** bao nhiêu người xử lý, mỗi cảnh báo mấy phút? Bỏ sót thì mất bao nhiêu, báo nhầm thì phiền ai? Có nhãn kết quả cũ không?

**Tính:** 5.000 × 5% = 250 cảnh báo thật. 5.000 × 6 phút = 500 giờ, tức khoảng 60 người. Chắc chắn họ đang bỏ qua phần lớn.

**Chia:** (1) gộp cảnh báo trùng của cùng một khách, (2) xếp thứ tự theo số tiền × khả năng, (3) làm mỗi cảnh báo nhanh hơn, (4) sửa luật tạo ra nhiều báo nhầm nhất.

**Lát cắt đầu tiên:** đếm báo nhầm theo từng luật. Thường vài luật tạo ra phần lớn. Chỉnh một luật, chạy song song luật cũ hai tuần để xem có bỏ sót không.

**Điều không được làm:** tắt luật chỉ vì ồn. Có thể có quy định bắt buộc, phải hỏi bên tuân thủ.

### Tự chấm
Hỏi ít nhất 5 câu, nói rõ giả định, có phép thử rẻ, có số đo, có rủi ro, có điều kiện đổi hướng. Mỗi ý 1 điểm, dưới 5 thì làm lại đề khác ngày mai.

## 2 | Ba bài code thực dụng
Mỗi bài 25 phút, có test. Lời giải ở dưới, đừng mở sớm.

1. **Log theo giờ.** Dòng dạng `2027-04-12T09:15:02 10.0.0.1 /api`. Trả về, với mỗi giờ, n địa chỉ gọi nhiều nhất. Dòng hỏng thì đếm và bỏ qua.
2. **Làm phẳng JSON.** `{"a": {"b": 1}, "c": [5, 6]}` thành `{"a.b": 1, "c.0": 5, "c.1": 6}`.
3. **Gộp lịch họp.** Các khoảng thời gian chồng nhau thì nhập lại thành một.

```python file=practice/week16.py
import re
from collections import Counter, defaultdict
from collections.abc import Iterable

LINE = re.compile(r"^(\d{4}-\d\d-\d\dT\d\d):\d\d:\d\d (\S+) \S+$")


def top_by_hour(lines: Iterable[str], n: int) -> tuple[dict[str, list[tuple[str, int]]], int]:
    hours: dict[str, Counter[str]] = defaultdict(Counter)
    bad = 0
    for line in lines:
        found = LINE.match(line.strip())
        if found:
            hours[found[1]][found[2]] += 1
        else:
            bad += 1
    # bằng điểm thì xếp theo chữ để kết quả luôn ổn định
    top = {h: sorted(c.items(), key=lambda x: (-x[1], x[0]))[:n] for h, c in sorted(hours.items())}
    return top, bad


def flatten(value: object, prefix: str = "") -> dict[str, object]:
    if isinstance(value, dict):
        items = [(str(k), v) for k, v in value.items()]
    elif isinstance(value, list):
        items = [(str(i), v) for i, v in enumerate(value)]
    else:
        return {prefix: value}
    if not items:
        return {prefix: value} if prefix else {}
    out: dict[str, object] = {}
    for key, child in items:
        out |= flatten(child, f"{prefix}.{key}" if prefix else key)
    return out


def merge(spans: list[tuple[int, int]]) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for start, end in sorted(spans):
        if out and start <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], end))
        else:
            out.append((start, end))
    return out
```
```python file=tests/test_week16.py
from practice.week16 import flatten, merge, top_by_hour


def test_top_by_hour():
    lines = [
        "2027-04-12T09:15:02 b /x",
        "2027-04-12T09:16:02 a /x",
        "2027-04-12T09:17:02 a /x",
        "hỏng",
        "2027-04-12T10:00:00 c /x",
    ]
    top, bad = top_by_hour(lines, 1)
    assert top == {"2027-04-12T09": [("a", 2)], "2027-04-12T10": [("c", 1)]}
    assert bad == 1


def test_flatten():
    assert flatten({"a": {"b": 1}, "c": [5, 6]}) == {"a.b": 1, "c.0": 5, "c.1": 6}
    assert flatten({"a": {}, "b": None}) == {"a": {}, "b": None}


def test_merge():
    assert merge([(5, 6), (1, 3), (2, 4)]) == [(1, 4), (5, 6)]
    assert merge([(1, 9), (2, 3)]) == [(1, 9)]
```
**Bẫy ở bài 3:** quên `max`. Khoảng (1, 9) chứa (2, 3), nếu lấy điểm cuối của cái sau thì thành (1, 3).

**Câu hỏi thêm người phỏng vấn hay đưa ra:** "File 100 GB thì sao?" Bài 1 đã đọc từng dòng nên bộ nhớ chỉ tăng theo số địa chỉ khác nhau. Nói được điều đó là đủ.

## 3 | Ba câu chuyện STAR
Ba câu chuyện tốt trả lời được khoảng mười câu hỏi khác nhau.

### Chuyện nên chuẩn bị
1. **Bất đồng** với người có quyền hơn.
2. **Thất bại** có phần lỗi của bạn.
3. **Nói không** với khách hoặc sếp.

### Mẫu đã viết (thay bằng chuyện thật của bạn)
> **Situation.** Two days before a release, our checks showed a payment form could submit twice.
>
> **Task.** I owned the release decision for the web app, and the product lead wanted to ship.
>
> **Action.** I didn't argue about risk in general. I reproduced it on her phone. Then I offered two options: ship without that form on Friday, or ship everything on Tuesday. I told her which one I'd pick and why.
>
> **Result.** We shipped on Friday without the form, and added it on Tuesday. No duplicate payments.
>
> **Learned.** I raised it late. Since then the double-submit check runs on every pull request.

### Vì sao mẫu này tốt
- Có một hành động cụ thể người nghe hình dung được: "on her phone".
- Có lựa chọn, không chỉ có lời cảnh báo.
- Phần bài học thừa nhận lỗi của mình và có thay đổi thật.

### Đổi một chuyện cho nhiều câu hỏi
Cùng chuyện trên trả lời được "conflict", "influence without authority", "quality versus speed". Đổi câu mở đầu, giữ phần giữa.

**Tự thử:** kể trong 2 phút, ghi âm. Gạch mỗi chữ "we". Chữ nào thật ra là "I" thì đổi lại.
