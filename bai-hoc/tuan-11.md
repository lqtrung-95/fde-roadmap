# Chặng 11

## 0 | Viết MCP server
Ổ cắm chuẩn. Bạn làm một ổ, nhiều loại ứng dụng AI cắm vào được.
```python file=kyb/mcp_server.py
import json
from pathlib import Path

from mcp.server import MCPServer

from kyb.tools import match_watchlist

RULES = "Cá nhân nắm từ 25% vốn trở lên phải kê khai. (Quy định mẫu để học.)"


def build(companies: dict[str, dict], watchlist: list[str]) -> MCPServer:
    mcp = MCPServer("kyb", version="0.1.0")

    @mcp.tool()
    def lookup_company(tax_code: str) -> dict:
        """Tra công ty theo mã số thuế 10 chữ số. Trả found=false nếu không có."""
        found = companies.get(tax_code)
        return {"found": True, **found} if found else {"found": False}

    @mcp.tool()
    def check_watchlist(name: str) -> dict:
        """So họ tên một người với danh sách cần chú ý. Kết quả gần giống cần người xem."""
        return {"hits": match_watchlist(name, watchlist)}

    @mcp.tool()
    def missing_documents(uploaded: list[str]) -> list[str]:
        """Các giấy tờ bắt buộc còn thiếu, tính từ danh sách đã nộp."""
        return sorted({"license", "charter"} - set(uploaded))

    @mcp.resource("kyb://rules")
    def rules() -> str:
        """Quy định đang áp dụng."""
        return RULES

    return mcp


if __name__ == "__main__":
    data = json.loads(Path("data/demo.json").read_text(encoding="utf-8"))
    build(data["companies"], data["watchlist"]).run()
```
```json file=data/demo.json
{
  "companies": {"0312345678": {"name": "Công ty An Phát (dữ liệu giả)", "active": true}},
  "watchlist": ["Nguyễn Văn Hùng"]
}
```
- **Tool** là việc mô hình có thể xin làm. **Resource** là tài liệu để đọc.
- Dòng mô tả trong `""" """` chính là thứ mô hình đọc để chọn tool. Viết cẩn thận như viết prompt.
- Bản này dùng SDK `mcp` phiên bản 2. Bài cũ trên mạng dùng `FastMCP` của bản 1, đường import đó không còn.

### Test không cần mở ứng dụng nào
```python file=tests/test_mcp.py
import asyncio

from mcp import Client

from kyb.mcp_server import build


def test_tools_over_protocol():
    server = build({"0312345678": {"name": "A", "active": True}}, ["Nguyễn Văn Hùng"])

    async def go():
        async with Client(server) as client:
            names = {t.name for t in (await client.list_tools()).tools}
            hit = await client.call_tool("check_watchlist", {"name": "nguyen van hung"})
            miss = await client.call_tool("lookup_company", {"tax_code": "9"})
            return names, hit, miss

    names, hit, miss = asyncio.run(go())
    assert names == {"lookup_company", "check_watchlist", "missing_documents"}
    assert "Nguyễn Văn Hùng" in hit.content[0].text
    assert "false" in miss.content[0].text
```

### Cắm vào ứng dụng
Ứng dụng hỗ trợ MCP trên máy cần biết lệnh chạy server:
```json
{
  "mcpServers": {
    "kyb": {
      "command": "uv",
      "args": ["run", "--directory", "/duong/dan/toi/kyb-lab", "python", "-m", "kyb.mcp_server"]
    }
  }
}
```
**Bẫy số 1:** server kiểu này nói chuyện qua stdout. Một lệnh `print` để gỡ lỗi sẽ phá hỏng giao thức. In ra stderr hoặc dùng logging.

**Tự thử:** hỏi ứng dụng "công ty 0312345678 còn thiếu giấy tờ gì nếu đã nộp license?". Xem nó chọn đúng tool không. Chọn sai thì sửa mô tả, đừng sửa code.

## 1 | Phân quyền và SSO
### Lọc quyền ở nơi lấy dữ liệu
Thủ thư chỉ đưa sách bạn được mượn. Không phải đưa hết sách rồi dặn "đừng đọc quyển kia".
```python file=kyb/access.py
from dataclasses import dataclass

from kyb.auth import User


@dataclass(frozen=True)
class CaseFile:
    id: int
    owner: str
    text: str


def visible(user: User, files: list[CaseFile]) -> list[CaseFile]:
    """Người duyệt xem hết, chuyên viên xem hồ sơ của mình, vai khác không xem gì."""
    if user.role == "reviewer":
        return files
    if user.role == "analyst":
        return [f for f in files if f.owner == user.name]
    return []


def search_files(user: User, files: list[CaseFile], query: str) -> list[CaseFile]:
    allowed = visible(user, files)  # lọc trước, tìm sau
    return [f for f in allowed if query.lower() in f.text.lower()]
```
```python file=tests/test_access.py
from kyb.access import CaseFile, search_files
from kyb.auth import User

FILES = [CaseFile(1, "lan", "Hồ sơ An Phát"), CaseFile(2, "minh", "Hồ sơ Bình Minh")]


def ids(role, name="lan"):
    return [f.id for f in search_files(User(name, role), FILES, "hồ sơ")]


def test_roles():
    assert ids("reviewer") == [1, 2]
    assert ids("analyst") == [1]
    assert ids("viewer") == []
    assert ids("vai-la") == []
```
Vai trò lạ thì không thấy gì. Mặc định phải là **đóng cửa**.

Trong Postgres, việc lọc nằm ngay trong câu `WHERE`, hoặc dùng row-level security để database tự chặn cả khi code quên.

### Agent đeo thẻ của ai?
Tool phải chạy với quyền của **người đang hỏi**, không phải tài khoản tổng. Truyền `user` từ phiên đăng nhập vào hàm tool. Đừng cho mô hình tự điền tham số `user`, vì nó có thể bị dụ điền tên người khác.

### Luồng SSO bằng OIDC
1. Người dùng mở ứng dụng, chưa đăng nhập.
2. Chuyển sang trang đăng nhập của công ty họ, kèm `state`, `nonce` và PKCE.
3. Họ đăng nhập ở đó. Ứng dụng của bạn không bao giờ thấy mật khẩu.
4. Quay về kèm `code`. Server đổi lấy `id_token`.
5. Server kiểm `id_token`: chữ ký theo khoá công khai của nơi cấp, `iss` đúng nơi cấp, `aud` đúng ứng dụng mình, chưa hết hạn, `nonce` khớp.
6. Lấy nhóm người dùng, đổi ra vai trò, tạo phiên.

Đừng tự viết bước 5. Dùng thư viện đã được kiểm chứng như Authlib.

### Câu hỏi cho IT phía khách
- Đang dùng nhà cung cấp danh tính nào? OIDC hay SAML?
- Nhóm nào được vào ứng dụng, tên nhóm là gì?
- Người nghỉ việc thì bao lâu bị khoá?
- Ai duyệt việc đăng ký ứng dụng mới, mất mấy ngày? *(Câu này hay làm trễ dự án nhất.)*

**Tự thử:** hỏi trợ lý bằng tài khoản analyst "tóm tắt hồ sơ của Minh". Viết một test chứng minh kết quả rỗng.

## 2 | Nối vào công cụ khách đang dùng
Đừng bắt khách mở thêm một trang mới. Mang kết quả tới chỗ họ ngồi cả ngày.

### Gửi thông báo vào Slack
```python file=kyb/notify.py
import httpx


def review_message(company: str, reasons: list[str], url: str) -> dict:
    lines = "\n".join(f"• {r}" for r in reasons)
    return {
        "text": f"Cần duyệt: {company}",  # dùng cho thông báo và trình đọc màn hình
        "blocks": [
            {"type": "section", "text": {"type": "mrkdwn", "text": f"*Cần duyệt:* {company}"}},
            {"type": "section", "text": {"type": "plain_text", "text": lines}},
            {"type": "section", "text": {"type": "mrkdwn", "text": f"<{url}|Mở hồ sơ>"}},
        ],
    }


def send(client: httpx.Client, webhook_url: str, message: dict) -> None:
    client.post(webhook_url, json=message, timeout=10).raise_for_status()
```
Tạo Incoming Webhook trong phần cài đặt ứng dụng Slack để có `webhook_url`. URL này là bí mật, ai có cũng gửi tin được.

Không đưa số giấy tờ hay dữ liệu cá nhân vào tin nhắn. Chỉ gửi lý do ngắn và đường dẫn, người có quyền mở ra mới xem được.

### Danh sách kiểm khi tích hợp bất kỳ hệ thống nào
1. Đăng nhập bằng gì, ai cấp, bao lâu hết hạn?
2. Giới hạn bao nhiêu lần gọi?
3. Có môi trường thử không, hay chỉ có hệ thống thật?
4. Phân trang và báo lỗi ra sao?
5. Có webhook hay phải hỏi định kỳ?
6. Khi hệ thống đó sập, người dùng của mình thấy gì?

Hỏi câu 1 và 3 ngay tuần đầu. Chờ cấp quyền thường lâu hơn viết code.

**Tự thử:** ngắt mạng rồi gửi. Hồ sơ có vẫn được lưu dù Slack lỗi không? Thông báo hỏng không được làm hỏng nghiệp vụ.

## 3 | Đề nghị pilot dài một trang
Khách không đọc ba trang. Một trang trả lời: được gì, mất gì, rủi ro gì.

### Mẫu đã điền
> **Thử nghiệm: giảm thời gian nhập hoá đơn**
>
> **Vấn đề.** Chị Hoa và hai bạn mất khoảng 12 giờ mỗi tuần nhập 40 hoá đơn. Phần mệt nhất là gọi lại vì ảnh mờ.
>
> **Đề nghị.** Trong 5 tuần, em làm một công cụ đọc ảnh, điền sẵn thông tin và đánh dấu chỗ không chắc. Người của mình soát trước khi lưu.
>
> **Coi là thành công khi.** Từ 18 phút xuống dưới 8 phút mỗi hoá đơn, lỗi không tăng.
>
> **Em cần.** 60 hoá đơn đã che thông tin. 30 phút mỗi tuần của chị Hoa. Một người có quyền quyết định dự buổi cuối.
>
> **Không làm trong đợt này.** Hợp đồng, chữ viết tay, tự ghi vào phần mềm kế toán.
>
> **Dữ liệu.** Chỉ dùng cho thử nghiệm này, xoá sau 30 ngày kể từ khi kết thúc. Bên cung cấp mô hình AI xử lý ảnh theo điều khoản đính kèm.
>
> **Chi phí.** [ghi số tiền hoặc miễn phí đổi lấy quyền kể lại câu chuyện]. Dừng lúc nào cũng được.

### Trước khi gửi
- Kiểm hợp đồng lao động của bạn về việc làm ngoài và xung đột lợi ích.
- Kiểm khách có được phép đưa dữ liệu đó cho bạn không.
- Đọc điều khoản dữ liệu của nhà cung cấp mô hình, và gửi link thật.

### Tin nhắn gửi kèm
> "Chị Hoa ơi, hôm trước chị kể tuần nào cũng phải gọi lại chục lần vì ảnh mờ. Em viết thử một trang về cách mình có thể giảm việc đó. Chị xem giúp em phần 'vấn đề' đã đúng chưa nhé, sai chỗ nào em sửa."

Xin họ **sửa** thay vì xin họ **đồng ý**. Người đã sửa sẽ thấy đó là kế hoạch của mình.

**Tự thử:** gửi cho hai nơi. Chỉ gửi một thì bạn sẽ ngồi chờ.
