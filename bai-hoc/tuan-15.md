# Chặng 15

## 0 | Đưa cho khách dùng thật
Bàn giao nhà: điện nước chạy, chìa khoá đủ, có số gọi thợ.

### Danh sách trước khi mở cửa
- [ ] Mỗi người một tài khoản, xoá được từng người.
- [ ] Sao lưu tự động, và **đã thử khôi phục** một lần.
- [ ] Trang báo lỗi nói tiếng người, kèm mã để bạn tra trace.
- [ ] Cảnh báo gửi về điện thoại bạn khi lỗi liên tục.
- [ ] Giới hạn chi tiêu mỗi ngày cho API mô hình.
- [ ] Nút hoặc cách quay về làm tay ngay lập tức.
- [ ] Runbook đã được người khác làm thử.

### Runbook mẫu
> **Dấu hiệu:** tải hoá đơn lên, quay mãi không xong.
>
> **Kiểm 1 phút:** mở trang trạng thái. "Hàng đợi" trên 20 là nghẽn.
>
> **Làm ngay:** nhập tay như cũ, file đã tải lên không mất.
>
> **Kỹ thuật:** xem log worker. Lỗi 429 thì chờ 10 phút. Lỗi khác thì khởi động lại worker.
>
> **Quá 30 phút:** gọi [tên, số]. Thông báo trong nhóm: "Công cụ đang nghẽn, mọi người nhập tay giúp em tới khi em báo lại."

### Mở từ từ
Ngày 1: một người, 5 hoá đơn. Ngày 3: hai người. Tuần sau: cả nhóm. Lỗi ngày đầu chỉ ảnh hưởng một người.

**Tự thử:** tắt worker lúc khách không dùng và nhờ người khác xử lý chỉ bằng runbook. Họ hỏi bạn câu nào thì thêm câu đó vào.

## 1 | Dạy 2–3 người dùng trong 30 phút
Dạy đi xe đạp thì cho họ ngồi lên xe, không chiếu slide về bánh răng.

### Buổi dạy
1. (3 phút) "Công cụ này đọc hộ, các chị vẫn là người quyết định."
2. (5 phút) Bạn làm một hoá đơn, nói từng bước.
3. (15 phút) Mỗi người làm ba cái của chính họ. Bạn đứng sau, tay để trong túi.
4. (5 phút) Cố ý cho một ảnh mờ. Chỉ cách nhận ra và sửa.
5. (2 phút) Kẹt thì hỏi ai, ở đâu.

### Tài liệu một trang
Ba hình chụp có mũi tên, năm dòng chữ, một số điện thoại. In ra dán cạnh màn hình.

### Khi có người sợ mất việc
Đừng gạt đi. Đừng hứa điều bạn không quyết được.
> "Em hiểu chị lo. Đợt này mục tiêu là bớt phần gõ và gọi lại. Sau đó công việc sắp xếp thế nào là anh Nam quyết, em không dám hứa thay. Em có thể nhờ anh Nam nói rõ với cả nhóm trong tuần này."

Rồi báo cho anh Nam. Nỗi lo không được trả lời sẽ biến thành "công cụ này hay sai lắm".

**Tự thử:** hai ngày sau quay lại, nhờ họ làm một ca không có bạn nhắc. Quên bước nào thì sửa giao diện, đừng dạy lại.

## 2 | CV một trang cho FDE
Người đọc lướt khoảng nửa phút. Họ tìm ba thứ: viết code thật, đã đưa AI vào dùng, làm với khách.

### Khung
```text
[HỌ TÊN]  |  Ho Chi Minh City  |  email  |  GitHub  |  LinkedIn
Product engineer who ships AI tools with the people who use them.

SELECTED WORK
Invoice assistant for a [size]-person accounting team          2027
- Cut hands-on time per invoice from [a] to [b] minutes, measured on [n] real invoices
- Ran discovery, scoped five weeks, trained [k] users, handed over with a runbook
KYB Copilot (synthetic data)                                    2027
- Agent + rules pipeline; [x]% correct on 60 cases, 0 trap files auto-approved
- Python, FastAPI, Postgres, MCP, AWS; evals block merges in CI

EXPERIENCE
[Company], Frontend Engineer                                    20xx-now
- Led [thing] used by [who]; result [number you may share]
- Designed the pre-release test layer with Playwright

EDUCATION
Georgia Tech, MSCS (in progress)
SKILLS  Python, TypeScript, React, SQL, AWS, LLM evals
```

### Sửa một dòng, từng bước
1. "Worked on frontend." Ai cũng viết được.
2. "Built review screens in React." Rõ hơn, chưa có kết quả.
3. "Built the review screens 12 analysts use daily; median review fell from 9 to 6 minutes." Có người dùng, có số.

Số trong ví dụ là giả. Chỉ dùng số thật, và kiểm xem công ty có cho phép công khai không.

### Lỗi hay gặp
- Liệt kê 25 công nghệ.
- Ghi "expert in LLMs" sau 6 tháng.
- Không ghi dự án dùng dữ liệu giả. Bị hỏi ra thì mất lòng tin ở mọi dòng khác.

**Tự thử:** đưa CV cho một người trong 30 giây, lấy lại, hỏi họ nhớ được gì. Họ phải nhắc tới khách hàng hoặc con số.

## 3 | Nộp ba đơn thử
Thả ba con thuyền giấy xem dòng nước chảy về đâu trước khi thả cả đội tàu.

### Chọn ba nơi khác nhau
Một nơi khớp nhất, một nơi hơi với, một nơi có người quen giới thiệu.

### Mỗi đơn 25 phút
1. (5 phút) Gạch chân ba yêu cầu quan trọng nhất trong tin.
2. (10 phút) Sửa ba dòng đầu CV để trả lời đúng ba yêu cầu đó.
3. (10 phút) Viết thư 120 từ.

### Thư mẫu
> Hi [name],
>
> Your post says the first ninety days are spent inside a customer's operations team. That is the part I would like to do.
>
> This spring I worked with a small accounting team that was retyping invoices. I watched them work for a week, found that half the time went into chasing missing details, and built a tool around that. Hands-on time dropped from [a] to [b] minutes.
>
> I have [n] years in frontend, and I now build the backend and the evals as well. I'd be glad to walk you through what went wrong in that project too.
>
> [Name]

Câu cuối khiến người ta muốn gọi. Ít ai tự đề nghị kể chỗ sai.

### Ghi lại
Ngày nộp, bản CV nào, nguồn tin, ngày nhắc lại (sau 7 ngày làm việc).

**Tự thử:** đọc thư, xoá tên công ty. Nếu gửi được cho nơi khác mà không ai nhận ra thì nó chưa đủ riêng.

## 4 | Phác thiết kế hệ thống cho doanh nghiệp
Vẽ nhà cho người khác ở thì hỏi họ có mấy con trước khi vẽ phòng.

### Trình tự 45 phút
| Phút | Việc |
|---|---|
| 0–8 | Hỏi: ai dùng, bao nhiêu, dữ liệu gì, ràng buộc bảo mật, hệ thống cũ nào |
| 8–12 | Ước lượng: số yêu cầu mỗi ngày, dung lượng, độ trễ chấp nhận được |
| 12–25 | Vẽ luồng chính, một đường duy nhất từ người dùng tới kết quả |
| 25–38 | Đào sâu hai chỗ rủi ro nhất |
| 38–45 | Hỏng thì sao, đo gì, triển khai từng bước thế nào |

### Ước lượng bằng phép tính dễ
8.000 nhân viên, 20% dùng mỗi ngày, mỗi người 5 câu: 8.000 câu mỗi ngày. Dồn trong 8 giờ là 1.000 câu mỗi giờ, khoảng 0,3 câu mỗi giây. Giờ cao điểm gấp 5 là 1,5 câu mỗi giây. **Không cần kiến trúc khổng lồ.** Nói được câu này là ghi điểm.

### Những điều doanh nghiệp luôn quan tâm
Đăng nhập, phân quyền, kiểm toán, dữ liệu ở đâu, tích hợp hệ cũ, ai trực khi hỏng, quay lui thế nào.

**Tự thử:** thiết kế "công cụ hoá đơn cho 50 văn phòng kế toán". Điểm khó mới là gì? Dữ liệu của văn phòng này không được lộ sang văn phòng kia.
