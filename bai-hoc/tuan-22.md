# Chặng 22

## 0 | Hai mươi câu xoáy vào dự án của bạn
Trẻ con hỏi "vì sao" năm lần. Người thật sự làm trả lời được lần thứ năm.

### Danh sách
**Vấn đề:** 1. Ai khổ vì việc này, khổ thế nào? 2. Sao không mua công cụ có sẵn? 3. Không làm gì thì sao? 4. Bạn đo lúc đầu ra sao?

**Quyết định:** 5. Quyết định khó nhất? 6. Phương án đã loại? 7. Vì sao chọn mô hình này? 8. Phần nào cố ý không dùng AI? 9. Nếu làm lại từ đầu?

**Chất lượng:** 10. Đúng bao nhiêu, đo thế nào? 11. Ai gán nhãn? 12. Kiểu sai tệ nhất? 13. Bằng cách nào biết nó đang tệ đi?

**Vận hành:** 14. Một ca tốn bao nhiêu? 15. Nhà cung cấp mô hình sập thì sao? 16. Ai trực? 17. Dữ liệu ở đâu?

**Con người:** 18. Lần khách không vui? 19. Bạn đã nói không với điều gì? 20. Phần nào là bạn làm, phần nào là người khác?

### Mẫu trả lời ba lớp
> **Câu 7.** "Haiku for extraction, a larger model for the agent."
> **Vì sao?** "Extraction was as accurate with the small model on our set, and cheaper per file."
> **Bằng chứng?** "I ran both on 60 cases. The difference was one case, and it was a scan nobody could read."

Lớp 1 là câu trả lời, lớp 2 là lý do, lớp 3 là số liệu. Chỉ đưa lớp 2 và 3 khi được hỏi, đừng tuôn hết.

**Tự thử:** câu nào không có lớp 3 thì hoặc đi đo, hoặc tập nói "tôi chưa đo điều đó".

## 1 | Sửa lỗi trong code lạ
Thợ sửa ống nước không đọc bản vẽ cả toà nhà. Họ tìm chỗ rỉ nước rồi lần ngược lên.

### Trình tự 45 phút
1. **Chạy test (3 phút).** Cái nào đỏ, thông báo gì.
2. **Tái hiện lỗi nhỏ nhất (7 phút).**
3. **Đi theo một dữ liệu (15 phút)** từ đầu vào tới chỗ sai. In giá trị ở giữa đường.
4. **Nói giả thuyết trước khi sửa.** "Em nghĩ danh sách bị sửa trong lúc đang lặp."
5. **Sửa nhỏ nhất, thêm test (10 phút).**
6. **Tìm lỗi cùng kiểu ở chỗ khác (5 phút).**

### Bài tập: tìm bốn lỗi
```python
def remove_expired(items, now):
    for item in items:
        if item["expires"] < now:
            items.remove(item)
    return items

def average(values):
    return sum(values) / len(values)

def find_user(users, user_id):
    for u in users:
        if u["id"] is user_id:
            return u

def add_tag(user, tag, tags=[]):
    tags.append(tag)
    user["tags"] = tags
    return user
```
<details><summary>Xem đáp án</summary>

1. `remove_expired` xoá trong lúc lặp nên bỏ sót phần tử ngay sau. Sửa: `return [i for i in items if i["expires"] >= now]`. Nhớ hỏi: có ai đang dựa vào việc danh sách gốc bị thay đổi không?
2. `average([])` chia cho 0. Hỏi: danh sách rỗng nên trả gì?
3. `is` so xem có phải cùng một đối tượng, không so giá trị. Với số nhỏ nó tình cờ đúng, với số lớn hoặc chuỗi thì sai. Dùng `==`.
4. `tags=[]` dùng chung giữa mọi người dùng. Người này có nhãn của người kia.

</details>

Lỗi 3 nguy hiểm nhất vì test với id nhỏ vẫn xanh.

**Tự thử:** lấy một thư viện nhỏ trên GitHub, chọn một issue đã sửa, quay về commit trước đó, tự tìm lỗi rồi so với bản sửa thật.

## 2 | Học một thứ lạ trong 60 phút
Bị thả xuống thành phố lạ với một tấm bản đồ. Không học thuộc bản đồ, chỉ tìm đường tới khách sạn.

### Cách đọc tài liệu lạ
1. **(5 phút)** Nó giải quyết việc gì? Nói bằng một câu.
2. **(10 phút)** Chạy ví dụ nhỏ nhất, y nguyên.
3. **(10 phút)** Tìm 3–5 khái niệm chính. Vẽ mũi tên giữa chúng.
4. **(25 phút)** Sửa ví dụ thành bài của mình, mỗi lần đổi một thứ.
5. **(10 phút)** Đọc phần giới hạn và lỗi thường gặp.

### Nói gì khi làm trước mặt người khác
- "I'll run the smallest example first so I know my setup works."
- "This looks like a queue with acknowledgements, so I expect a way to say 'done'. Let me look for it."
- "I don't understand this part yet. I don't need it for the task, so I'm moving on."

So thứ lạ với thứ đã biết là kỹ năng họ muốn thấy.

### Thứ để luyện, mỗi tuần một cái
DuckDB, Redis Streams, Temporal, một API của hãng vận chuyển.

**Tự thử:** chọn DuckDB. Trong 60 phút: đọc một file CSV, tính tổng theo tháng, xuất ra Parquet. Hôm sau giải thích cho người khác trong 3 phút.

## 3 | Nộp 5 đơn, dùng câu chuyện mới nhất
Mỗi buổi phỏng vấn đều cho bạn một mẩu tin. Ghi ngay trong 15 phút sau khi xong:

| | |
|---|---|
| Ba câu họ hỏi | |
| Câu tôi trả lời yếu nhất | |
| Điều họ hỏi đi hỏi lại | |
| Sửa gì trước lần sau | |

Nếu ba công ty liên tiếp hỏi cùng một thứ, ví dụ Kubernetes, thì dành 3 giờ học đủ để nói chuyện: pod, deployment, service, vì sao cần, khi nào không cần. Nói thật mức độ: "I've used ECS in production and Kubernetes only for learning."

**Tự thử:** xếp lại 5 đơn này theo loại công ty đã phản hồi bạn, không theo loại bạn thích.

## 4 | Hai đề decomposition về hệ thống con người
Đề khó nhất là đề mà công nghệ không phải vấn đề.

### Đề: "Đội bán hàng nói CRM vô dụng, không ai nhập liệu."
**Hỏi:** ai cần dữ liệu đó, để làm gì? Nhập một khách mất mấy phút? Người bán giỏi nhất ghi ở đâu? Sếp có dùng CRM khi họp không?

**Chia:** không **muốn** nhập (không được lợi), không **kịp** nhập (quá lâu), không **biết** nhập gì (quá nhiều trường).

**Phép thử:** xem 5 người làm việc nửa ngày. Đếm số trường bắt buộc, và số trường có ai đó thật sự đọc.

**Lát cắt đầu:** xoá các trường không ai đọc. Sau cuộc gọi, soạn sẵn ghi chú để người bán chỉ sửa và bấm lưu. Đổi lại, cho họ một thứ có ích: "sáng nay nên gọi 5 khách này".

**Đo:** phần trăm cuộc gọi có ghi chú trong 24 giờ. **Đừng** đo số trường được điền, vì người ta sẽ điền bừa.

**Rủi ro:** người bán lo dữ liệu dùng để soi họ. Phải để quản lý nói rõ dữ liệu dùng làm gì.

### Tự làm
"Công ty 300 người có 40 nhóm chat, quyết định nào cũng bị thất lạc."

**Tự thử:** với mỗi đề, thêm một câu: "Nếu không được dùng phần mềm, tôi sẽ làm gì?" Nhiều khi câu trả lời đó là lát cắt đầu tiên tốt nhất.
