# Chặng 19

## 0 | Nộp 8 đơn một tuần mà không cẩu thả
Câu cá: đúng chỗ, đúng mồi, đều đặn. Không phải quăng cả thùng mồi xuống hồ.

### Lịch 3 giờ
- Thứ Hai (45 phút): chọn 8 tin, xếp hạng.
- Thứ Ba và thứ Tư (mỗi hôm 1 giờ): 4 đơn mỗi hôm.
- Thứ Sáu (15 phút): cập nhật bảng, nhắc lại đơn cũ.

### Ba dòng đầu CV đổi theo tin
| Tin nhấn mạnh | Đưa lên đầu |
|---|---|
| "customer-facing", "discovery" | pilot |
| "agents, evals, production" | KYB Copilot |
| "full-stack, prototypes" | giao diện React và tốc độ ra bản thử |

Phần dưới CV giữ nguyên. Chỉ đổi thứ tự và nhấn mạnh, không đổi sự thật.

### Tin nhắc lại sau 7 ngày làm việc
> Hi [name], I applied for the FDE role last week. Since then I've finished a write-up of a five-week pilot with an accounting team, including what I got wrong: [link]. Happy to talk if it's useful.

Mang theo **thứ mới**, đừng chỉ hỏi "có tin gì chưa".

**Tự thử:** đo thời gian một đơn. Quá 40 phút thì bạn đang viết lại từ đầu, hãy làm sẵn ba bản CV theo ba kiểu trên.

## 1 | Xin giới thiệu
Xin người ta mở hộ cửa thì đưa sẵn chìa khoá.

### Ai có thể giới thiệu
Đồng nghiệp cũ, bạn học OMSCS, người bạn đã hỏi chuyện ở chặng 3, khách pilot.

### Tin nhắn
> Hi Minh, hope the logistics rollout settled down. The company has an opening for a forward-deployed engineer: [link]. It asks for people who can run discovery and ship, and I just finished a five-week pilot doing that: [link].
>
> Would you be comfortable referring me? If you don't know my work well enough, that's completely fine. In that case, is there someone on the team I could ask two questions?
>
> Here is a line you could paste: "[Your name] ran a pilot with an accounting team end to end and measured the result. Strong frontend, now full-stack with LLM evals."

- Nhắc chuyện của họ trước.
- Đưa sẵn đoạn để dán.
- Mở lối từ chối dễ chịu.

Dù kết quả ra sao, báo lại cho họ một câu. Nhiều người quên bước này.

**Tự thử:** viết đoạn "để dán" bằng giọng của **họ**, không phải giọng của bạn.

## 2 | Bốn đề decomposition
Hai đề có lời giải ngắn, hai đề tự làm.

### Đề A: "Ngân hàng mất 9 ngày để mở tài khoản doanh nghiệp."
**Hỏi:** 9 ngày là trung bình hay chậm nhất? Bao nhiêu ngày là **chờ**? Bao nhiêu hồ sơ bị trả lại, vì sao?

**Chia theo thời gian:** nộp → kiểm đủ giấy → thẩm tra → duyệt → mở. Với mỗi đoạn, tách "có người đang làm" và "đang nằm chờ".

**Giả thuyết hay đúng:** phần lớn là chờ khách bổ sung giấy, vì ngày thứ 4 mới phát hiện thiếu.

**Lát cắt đầu:** kiểm đủ giấy **ngay lúc nộp**, bằng danh sách theo loại hình công ty. Mô hình chỉ đọc loại giấy, luật quyết định thiếu gì.

**Đo:** tỉ lệ hồ sơ đủ ngay lần đầu, và số ngày trung vị. Giữ nguyên chất lượng thẩm tra: lấy mẫu cho người kiểm lại.

**Rủi ro:** nhanh hơn mà lọt hồ sơ xấu là thất bại. Bên tuân thủ phải tham gia từ ngày đầu.

### Đề B: "Hãng logistics muốn dùng AI cho tổng đài. Họ chưa biết muốn gì."
**Hỏi:** ai trong công ty muốn điều này, vì áp lực gì? Cuộc gọi nào nhiều nhất?

**Phép thử rẻ:** nghe 100 cuộc gọi, phân loại. Giả sử 45% hỏi "hàng của tôi ở đâu".

**Chia:** (1) khiến họ **không cần gọi**: tự nhắn tin khi trễ. (2) Tự trả lời câu hỏi vị trí. (3) Giúp tổng đài viên tìm thông tin nhanh hơn.

**Chọn (1) trước:** không cần AI, đánh vào 45% cuộc gọi, làm trong 2 tuần nếu có dữ liệu vị trí.

**Câu ghi điểm:** "I'd start with a text message, not a bot. If calls about location don't drop, my assumption about why people call is wrong, and I'd want to know that before building anything larger."

### Tự làm
- C: "Bệnh viện có 30% lịch hẹn bị bỏ."
- D: "Đội bán hàng nói CRM vô dụng, không ai nhập liệu."

**Gợi ý D:** hỏi ai được lợi khi nhập liệu. Người nhập không được gì thì công cụ nào cũng thất bại.

## 3 | Thiết kế RAG cho ngân hàng
Đề: 2 triệu tài liệu, 8.000 nhân viên, quyền theo phòng ban, dữ liệu không rời hệ thống ngân hàng.

### Nói theo thứ tự này
**1. Hỏi.** Loại tài liệu gì, ai được xem gì, thay đổi bao lâu một lần, có sẵn GPU không, sai thì hậu quả gì?

**2. Ước lượng.** 2 triệu tài liệu × 10 đoạn = 20 triệu đoạn. Vector 384 chiều, 4 byte mỗi số: khoảng 31 GB, chưa tính chỉ mục. Tải khoảng 1–2 câu mỗi giây lúc cao điểm. Khó ở quyền và độ đúng, không khó ở tải.

**3. Hai luồng.**
- **Nạp:** kho tài liệu → lấy nội dung **kèm quyền** → cắt theo cấu trúc → embedding → chỉ mục có nhãn quyền và ngày hiệu lực.
- **Hỏi:** SSO → lấy nhóm người dùng → tìm lai **có lọc quyền** → rerank → mô hình trả lời kèm trích dẫn → kiểm trích dẫn → ghi log.

**4. Đào sâu quyền.** Chép quyền vào chỉ mục thì nhanh nhưng có thể cũ. Trước khi hiện, hỏi lại hệ gốc cho 5 đoạn cuối cùng. Vừa nhanh vừa đúng lúc.

**5. Đào sâu chất lượng.** Bộ câu hỏi theo từng phòng. Đo recall riêng. Văn bản hết hiệu lực phải bị loại trước khi tìm.

**6. Mô hình chạy tại chỗ.** Tốn GPU và người vận hành, chất lượng có thể thấp hơn. Hỏi lại: "không rời hệ thống" có bao gồm cloud riêng của ngân hàng không? Câu trả lời này đổi cả thiết kế.

**7. Triển khai.** Một phòng, một loại tài liệu, 50 người, 4 tuần. Rồi mới mở rộng.

### Câu hỏi xoáy và cách đáp
- *"Nhân viên bị chuyển phòng thì sao?"* Quyền lấy theo nhóm từ SSO mỗi phiên, đoạn cuối cùng được kiểm lại ở hệ gốc.
- *"Sao không tinh chỉnh mô hình trên tài liệu?"* Khó xoá, không phân quyền được, không trích nguồn được, tài liệu đổi mỗi tuần.

**Tự thử:** vẽ lại từ trí nhớ trong 10 phút và nói thành tiếng.

## 4 | Hai bài code có bấm giờ
1. **Cache có hạn giờ** (30 phút): tối đa `size` phần tử, mỗi phần tử sống `ttl` giây, đầy thì bỏ cái lâu không dùng nhất.
2. **Thứ tự cài đặt** (25 phút): cho quan hệ phụ thuộc, trả thứ tự cài hợp lệ, báo lỗi nếu có vòng tròn.

```python file=practice/week19.py
from collections import OrderedDict
from graphlib import CycleError, TopologicalSorter


class TTLCache:
    def __init__(self, size: int, ttl: float) -> None:
        self.size, self.ttl = size, ttl
        self.data: OrderedDict[str, tuple[float, object]] = OrderedDict()

    def get(self, key: str, now: float) -> object | None:
        if key not in self.data:
            return None
        expires, value = self.data[key]
        if now >= expires:
            del self.data[key]
            return None
        self.data.move_to_end(key)
        return value

    def put(self, key: str, value: object, now: float) -> None:
        self.data[key] = (now + self.ttl, value)
        self.data.move_to_end(key)
        if len(self.data) > self.size:
            self.data.popitem(last=False)


def install_order(needs: dict[str, set[str]]) -> list[str]:
    try:
        return list(TopologicalSorter(needs).static_order())
    except CycleError as err:
        raise ValueError(f"phụ thuộc vòng tròn: {err.args[1]}") from err


def install_order_by_hand(needs: dict[str, set[str]]) -> list[str]:
    waiting = {k: set(v) for k, v in needs.items()}
    for deps in needs.values():
        for d in deps:
            waiting.setdefault(d, set())
    order: list[str] = []
    while waiting:
        ready = sorted(k for k, deps in waiting.items() if not deps)
        if not ready:
            raise ValueError("phụ thuộc vòng tròn")
        order += ready
        waiting = {k: deps - set(ready) for k, deps in waiting.items() if deps}
    return order
```
```python file=tests/test_week19.py
import pytest

from practice.week19 import TTLCache, install_order, install_order_by_hand


def test_cache():
    c = TTLCache(size=2, ttl=10)
    c.put("a", 1, now=0)
    c.put("b", 2, now=0)
    assert c.get("a", now=1) == 1  # a vừa được dùng
    c.put("c", 3, now=1)  # b bị bỏ
    assert c.get("b", now=1) is None
    assert c.get("a", now=10) is None  # hết hạn


@pytest.mark.parametrize("solve", [install_order, install_order_by_hand])
def test_order(solve):
    order = solve({"app": {"db", "log"}, "db": {"log"}})
    assert order.index("log") < order.index("db") < order.index("app")
    with pytest.raises(ValueError):
        solve({"a": {"b"}, "b": {"a"}})
```
Hỏi người phỏng vấn trước: "Em dùng thư viện chuẩn `graphlib` được không, hay anh muốn em tự viết?" Biết công cụ có sẵn là điểm cộng, và nhiều người sẽ bảo bạn tự viết.
