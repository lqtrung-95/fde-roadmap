# Chặng 14

## 0 | Nhận dữ liệu của khách cho đàng hoàng
Mượn sổ của người khác: chỉ mở trang được phép, không chép ra ngoài, trả đúng hẹn.

### Trước khi nhận file đầu tiên
1. Có thoả thuận bằng văn bản: dùng để làm gì, ai xem, giữ bao lâu.
2. Khách xác nhận họ được quyền chia sẻ dữ liệu này.
3. Đã nói rõ dữ liệu có đi qua nhà cung cấp mô hình AI, kèm link điều khoản.
4. Có chỗ nhận an toàn. Không nhận qua chat cá nhân.

### Quy trình 5 bước
1. Nhận vào thư mục riêng, mã hoá.
2. Che tên, số điện thoại, tài khoản. Che **trước** khi đưa vào hệ thống.
3. Ghi sổ: nhận gì, ngày nào, bao nhiêu file.
4. Chia ngay: 40 ca để chấm, trong đó 10 ca cất đi không đụng tới.
5. Đặt lịch nhắc ngày xoá.

Che bằng `mask` của chặng 12 chỉ bắt được phần có mẫu cố định. Mở từng file xem lại bằng mắt. Với PDF, tô đen lên trên không xoá chữ bên dưới, phải xuất ra ảnh mới.

### Khi khách gửi nhầm thứ nhạy cảm
> "Em thấy file số 12 có thông tin tài khoản ngân hàng. Em đã xoá bản của em. Chị gửi lại bản đã che giúp em nhé."

Báo ngay, không giữ lại. Cách bạn xử lý lúc này quyết định họ có tin bạn không.

**Tự thử:** thử tìm tên khách trong toàn bộ máy của bạn. Nó có nằm trong log, thư mục tải xuống, hay thùng rác không?

## 1 | Để khách chấm 40 ca
Bạn biết code, họ biết nghề. Đáp án đúng do họ quyết định.

### Chuẩn bị phiếu chấm dễ tới mức không cần hướng dẫn
| Ca | Trường | Công cụ đọc | Đúng? | Nếu sai, đúng là | Ghi chú |
|---|---|---|---|---|---|
| 01 | Mã số thuế | 0312345678 | ✔ | | |
| 01 | Tổng tiền | 1.250.000 | ✘ | 1.350.000 | cộng thiếu phí |

Mỗi ca dưới 1 phút. 40 ca không nên quá 45 phút, nếu không họ sẽ tick bừa.

### Ngồi cạnh 5 ca đầu
Nghe họ lẩm bẩm: "À, hãng này lúc nào cũng ghi ngày kiểu tháng trước." Quy tắc nghề hiện ra ở đây, không có trong tài liệu nào.

### Hai người chấm khác nhau
Đưa cả hai xem cùng lúc: "Ca này hai chị chấm khác nhau, mình theo cách nào?" Ghi câu trả lời thành luật. Đó là tài sản lớn hơn cả code.

### Thống nhất mức đạt trước khi có kết quả
"40 ca, 6 trường mỗi ca. Đúng từ 95% số trường, và không có ca nào sai tổng tiền mà không bị đánh dấu." Bàn sau khi đã thấy điểm thì ai cũng bẻ mức đạt theo điểm.

**Tự thử:** tìm một ca khách chấm "đúng" mà bạn thấy sai. Hỏi vì sao, trước khi sửa code.

## 2 | Demo hằng tuần
Khách không nhớ bạn đã code gì. Họ nhớ tuần này có gì hơn tuần trước.

### 30 phút, năm phần
1. **Nhắc mục tiêu** (1 phút): "Mình đang đi từ 11 phút xuống 5 phút."
2. **Điều tuần trước chị yêu cầu, em đã làm** (5 phút).
3. **Chị tự bấm thử** (12 phút). Bạn im lặng và ghi.
4. **Con số** (5 phút): tuần trước 81%, tuần này 90%, còn sai ở ảnh nghiêng.
5. **Chọn việc tuần sau** (7 phút): đưa ba việc, để họ xếp hạng.

### Ghi phản hồi nguyên văn
| Nguyên văn | Ý thật có thể là | Việc |
|---|---|---|
| "Chị không thấy nút lưu đâu" | nút nằm dưới màn hình | đưa lên trên |
| "Thôi để chị gõ tay cho nhanh" | sửa ô nào cũng phải bấm 3 lần | sửa ngay trong bảng |

Câu thứ hai là chuông báo động lớn nhất. Họ sắp bỏ dùng.

### Khi demo hỏng
> "Nó vừa hỏng, em chuyển sang bản quay hôm qua để mình xem tiếp. Em sẽ báo nguyên nhân trước 5 giờ chiều."

Đừng gỡ lỗi trước mặt khách quá 60 giây.

**Tự thử:** sau buổi, viết một dòng "tuần này khách quyết định điều gì". Không có quyết định nào thì buổi đó chỉ là trình diễn.

## 3 | Sửa ba nhóm lỗi lớn nhất
Vá lỗ thủng to nhất của thuyền trước, đừng đánh bóng mạn thuyền.

### Vòng lặp một ngày
1. Lấy các ca sai, gom nhóm như chặng 9.
2. Chọn một nhóm. Viết giả thuyết: "Sai vì ảnh nghiêng làm mất dòng cuối."
3. Kiểm giả thuyết trên 3 ca bằng tay trước khi code.
4. Sửa **một** thứ.
5. Chạy lại toàn bộ 30 ca đang dùng, xem nhóm khác có tụt không.
6. Ghi vào nhật ký, kể cả khi thất bại.

### Nhật ký thử nghiệm (số minh hoạ)
| Lần | Thay đổi | Đúng trước → sau | Giữ? |
|---|---|---|---|
| 1 | xoay ảnh thẳng trước khi đọc | 81% → 87% | có |
| 2 | thêm 5 ví dụ vào prompt | 87% → 87% | không, tốn thêm tiền |
| 3 | code cộng lại tổng, lệch thì đánh dấu | 87% → 88%, không còn sai tổng im lặng | có |

Lần 3 chỉ tăng 1 điểm phần trăm, nhưng nó xoá loại lỗi khách sợ nhất.

### Sửa bằng gì, theo thứ tự
Dữ liệu vào → luật bằng code → prompt → mô hình khác. Prompt dễ sửa nhất nên người ta hay sửa đầu tiên, nhưng luật bằng code thường bền hơn.

**Tự thử:** mở 10 ca giữ riêng **một lần**. Điểm thấp hơn hẳn 30 ca kia nghĩa là bạn đang học tủ.

## 4 | Cập nhật nửa trang cho sếp của khách
Người quyết định không dự demo. Họ đọc 30 giây trên điện thoại.

> **Hoá đơn, tuần 2/5: đúng tiến độ**
>
> Thời gian mỗi hoá đơn giảm từ 11 xuống khoảng 7 phút trên 12 ca thử. Mục tiêu là dưới 5.
>
> Đã xong: đọc được hoá đơn của 2 trên 3 nhà cung cấp.
> Tuần sau: nhà cung cấp thứ ba, xuất Excel.
>
> Cần anh Nam: cho phép 2 bạn kế toán dùng thử từ thứ Hai. Nếu lùi một tuần thì ngày kết thúc cũng lùi một tuần.

Dòng đầu là tình trạng. Chỉ một yêu cầu. Nói rõ nếu không có thì sao.

**Tin xấu cũng viết như vậy, và viết sớm:** "Chậm một tuần. Ảnh từ nhà cung cấp C mờ hơn dự kiến. Có hai lựa chọn..."

**Tự thử:** xoá mọi từ kỹ thuật. Đọc còn hiểu không? Nếu còn thì những từ đó vốn không cần.
