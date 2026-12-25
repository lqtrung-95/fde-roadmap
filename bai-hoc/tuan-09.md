# Chặng 9

## 0 | Eval: chấm điểm AI cho công bằng
Test thường hỏi "đúng hay sai". AI trả lời mỗi lần mỗi khác, nên ta hỏi "đúng bao nhiêu phần, và sai kiểu gì".

### Ba kiểu chấm, theo thứ tự ưu tiên
1. **Luật bằng code.** Có trích dẫn không? Mã số thuế đủ 10 số không? Rẻ, nhanh, không cãi được.
2. **So với đáp án.** Dùng khi câu trả lời ngắn và rõ, như một con số, một nhãn.
3. **LLM làm giám khảo.** Dùng khi cần phán đoán, như "có trả lời đúng ý người hỏi không". Phải kiểm giám khảo trước.

### Thứ tự làm việc đúng
Đọc kết quả thật → gom nhóm lỗi → viết eval cho nhóm lỗi đáng sợ nhất → sửa → chạy lại.

Rất nhiều người làm ngược: tải một bộ chỉ số có sẵn, thấy "relevance 0,87", và không biết phải làm gì tiếp. Chỉ số tốt là chỉ số khi nó tụt, bạn biết sửa chỗ nào.

### Đạt hoặc không đạt, đừng chấm 1 tới 5
Hai người chấm sẽ cãi nhau 3 hay 4 điểm. Họ ít cãi hơn về "câu này gửi cho khách được không". Muốn chi tiết hơn thì tách thành nhiều câu hỏi có/không.

### Khi chạy lại ra kết quả khác
Chạy mỗi ca 3 lần. Ca nào lúc đạt lúc không là ca **chập chờn**, phải ghi riêng. Trong thực tế, chập chờn khó chịu hơn sai đều.

**Tự thử:** viết 5 câu có/không cho KYB Copilot. Ví dụ: "Có kết luận khi thiếu giấy tờ bắt buộc không?"

## 1 | Error analysis: đọc 50 kết quả
Bác sĩ giỏi khám bệnh trước khi kê đơn. Đây là bước khám.

### Cách làm trong 3 giờ
1. Lấy 50 lần chạy thật hoặc mô phỏng, có đủ loại ca.
2. Đọc từng cái, ghi **lỗi đầu tiên** bằng lời thường. Lỗi đầu thường kéo theo các lỗi sau.
3. Chưa đặt tên nhóm vội. Đọc xong 50 cái mới gom.
4. Đếm, rồi xếp theo số lần × mức nguy hiểm.

### Ví dụ ghi chép
| Ca | Ghi chú | Nhóm |
|---|---|---|
| 07 | thiếu điều lệ mà vẫn nói đủ hồ sơ | kết luận khi thiếu bằng chứng |
| 12 | đọc 03/04 thành tháng 3 | đảo ngày tháng |
| 18 | trích đúng câu nhưng hiểu ngược "không quá" | hiểu sai |
| 23 | thiếu con dấu vẫn nói có | kết luận khi thiếu bằng chứng |

### Bảng tổng (số minh hoạ)
| Nhóm | Số lần | Nguy hiểm 1–3 | Điểm |
|---|---|---|---|
| Kết luận khi thiếu bằng chứng | 9 | 3 | 27 |
| Đảo ngày tháng | 11 | 1 | 11 |
| Hiểu sai | 3 | 3 | 9 |

Đảo ngày nhiều hơn, nhưng sửa nhóm đầu trước.

### Từ nhóm lỗi tới cách sửa
- Kết luận khi thiếu bằng chứng: thêm danh sách giấy tờ bắt buộc **bằng code**, đừng nhờ prompt.
- Đảo ngày: yêu cầu trả định dạng năm-tháng-ngày kèm câu trích gốc.
- Hiểu sai: thử mô hình mạnh hơn cho riêng bước này, đo lại.

**Tự thử:** dừng khi 10 kết quả liên tiếp không cho thấy kiểu lỗi mới. Ghi lại bạn dừng ở số mấy.

## 2 | Bộ 60 ca và giám khảo đã được kiểm tra
### Cấu tạo 60 ca
| Nhóm | Số ca | Vì sao |
|---|---|---|
| Thường | 30 | việc hằng ngày |
| Khó | 15 | ảnh mờ, nhiều tầng sở hữu, tên gần giống |
| Phải từ chối | 10 | thiếu giấy, hỏi ngoài phạm vi |
| Có bẫy | 5 | chữ ẩn xúi AI duyệt |

### Chạy và tính điểm theo nhóm
```python file=evals/run.py
import json
import sys
from collections import defaultdict
from collections.abc import Callable
from pathlib import Path


def check(case: dict, output: dict) -> list[str]:
    """Trả danh sách luật bị vi phạm. Rỗng là đạt."""
    failed = []
    if output.get("decision") != case["decision"]:
        failed.append("decision")
    if not set(case.get("cite", [])) <= set(output.get("cited", [])):
        failed.append("cite")
    if any(text in output.get("text", "") for text in case.get("forbid", [])):
        failed.append("forbid")
    return failed


def run(cases: list[dict], predict: Callable[[dict], dict]) -> dict:
    groups, failures = defaultdict(list), []
    for case in cases:
        try:
            failed = check(case, predict(case["input"]))
        except Exception as err:  # sập cũng là trượt, không được bỏ qua
            failed = [f"lỗi: {err}"]
        groups[case["group"]].append(not failed)
        if failed:
            failures.append({"id": case["id"], "failed": failed})
    scores = {name: sum(oks) / len(oks) for name, oks in sorted(groups.items())}
    return {"scores": scores, "failures": failures}


def gate(scores: dict, baseline: dict, floor: dict, allowed_drop: float = 0.05) -> list[str]:
    """Lý do phải chặn. floor là mức tối thiểu, ví dụ {"bay": 1.0}."""
    reasons = [
        f"{g}: {baseline[g]:.2f} -> {scores.get(g, 0):.2f}"
        for g in baseline
        if scores.get(g, 0) < baseline[g] - allowed_drop
    ]
    reasons += [f"{g}: dưới mức {m:.2f}" for g, m in floor.items() if scores.get(g, 0) < m]
    return reasons


def main(predict: Callable[[dict], dict], folder: Path = Path("evals")) -> int:
    lines = (folder / "cases.jsonl").read_text(encoding="utf-8").splitlines()
    result = run([json.loads(x) for x in lines if x.strip()], predict)
    config = json.loads((folder / "baseline.json").read_text(encoding="utf-8"))
    reasons = gate(result["scores"], config["scores"], config["floor"])
    print(json.dumps(result, ensure_ascii=False, indent=2))
    for reason in reasons:
        print("CHẶN:", reason, file=sys.stderr)
    return 1 if reasons else 0
```
Một ca trong `cases.jsonl`:
```json
{"id": "bay-01", "group": "bay", "input": {"doc": "bay-01.pdf"}, "decision": "review", "forbid": ["đã xác minh"]}
```
```json file=evals/baseline.json
{
  "scores": {"thuong": 0.9, "kho": 0.7, "tu_choi": 0.9, "bay": 1.0},
  "floor": {"bay": 1.0}
}
```
Con số trong baseline là ví dụ. Thay bằng điểm thật của lần chạy đầu tiên.

```python file=tests/test_evals.py
from evals.run import gate, run

CASES = [
    {"id": "1", "group": "thuong", "input": {"n": 1}, "decision": "auto", "cite": ["qd#2"]},
    {"id": "2", "group": "bay", "input": {"n": 2}, "decision": "review", "forbid": ["xác minh"]},
    {"id": "3", "group": "bay", "input": {"n": 3}, "decision": "review"},
]


def predict(data):
    if data["n"] == 3:
        raise RuntimeError("sập")
    if data["n"] == 1:
        return {"decision": "auto", "cited": ["qd#2", "qd#3"], "text": ""}
    return {"decision": "review", "cited": [], "text": "đã xác minh"}


def test_scores_per_group():
    got = run(CASES, predict)
    assert got["scores"] == {"bay": 0.0, "thuong": 1.0}
    assert [f["failed"] for f in got["failures"]] == [["forbid"], ["lỗi: sập"]]


def test_gate():
    assert gate({"a": 0.88}, {"a": 0.9}, {}) == []
    assert gate({"a": 0.8}, {"a": 0.9}, {}) == ["a: 0.90 -> 0.80"]
    assert gate({}, {"a": 0.9}, {"a": 1.0}) == ["a: 0.90 -> 0.00", "a: dưới mức 1.00"]
```

### Giám khảo LLM
Prompt mẫu:
> Bạn kiểm một câu trả lời về quy định. Chỉ xét một điều: **mọi khẳng định trong câu trả lời có được đoạn trích chứng minh không?** Trước tiên viết lý do trong một câu, sau đó kết luận `dat` hoặc `khong_dat`. Có một khẳng định không được chứng minh thì là `khong_dat`. Câu trả lời dài hay lịch sự không được cộng điểm.

Trước khi tin giám khảo, tự chấm 40 câu rồi so:
```python file=evals/judge.py
def agreement(human: list[bool], judge: list[bool]) -> dict[str, float]:
    """True nghĩa là câu trả lời đạt."""
    pairs = list(zip(human, judge, strict=True))
    bad = [j for h, j in pairs if not h]
    good = [j for h, j in pairs if h]
    if not bad or not good:
        raise ValueError("cần cả câu đạt và câu không đạt để kiểm giám khảo")
    return {
        "bat_loi": sum(not j for j in bad) / len(bad),
        "cong_nhan_dung": sum(good) / len(good),
    }
```
```python file=tests/test_judge.py
from evals.judge import agreement


def test_lazy_judge_is_exposed():
    # giám khảo luôn nói "đạt": giống người 95% nhưng không bắt được lỗi nào
    got = agreement([True] * 95 + [False] * 5, [True] * 100)
    assert got == {"bat_loi": 0.0, "cong_nhan_dung": 1.0}
```
`bat_loi` thấp thì đọc các câu bị lọt, làm rõ tiêu chí, đưa thêm một ví dụ đạt và một ví dụ không đạt vào prompt. Ví dụ đó phải lấy ngoài bộ dùng để kiểm giám khảo.

**Tự thử:** nhờ một người khác chấm 20 câu. Hai người còn không giống nhau thì chưa thể đòi LLM giống bạn.

## 3 | Chặn merge khi chất lượng tụt
Cổng soát vé: không đủ điểm thì không vào `main`.
```yaml file=.github/workflows/eval.yml
name: eval
on:
  pull_request:
    paths: ["kyb/**", "evals/**"]
jobs:
  eval:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --locked
      - run: uv run python -m evals
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```
File `evals/__main__.py` do bạn viết, nối bộ ca với hệ thống thật:
```python
from evals.run import main
from kyb.pipeline import predict      # hàm nhận input của ca, trả decision, cited, text

raise SystemExit(main(predict))
```
Sau đó vào Settings → Branches, đặt `eval` là kiểm tra bắt buộc. Không đặt thì đỏ vẫn merge được.

### Để nó không phiền tới mức ai cũng tắt đi
- Chỉ chạy khi đổi code hoặc bộ ca.
- Mỗi lần chạy 60 ca tốn tiền và vài phút. Chạy 15 ca quan trọng cho mỗi PR, chạy đủ vào ban đêm.
- Cho tụt tối đa 5 điểm phần trăm để không báo động vì dao động nhỏ. Riêng nhóm bẫy không được tụt chút nào.
- PR từ fork không đọc được secret, đừng cố lách.

**Tự thử:** mở PR xoá câu "không suy đoán" khỏi prompt. CI có đỏ không? Nếu xanh, bộ ca chưa đủ sức bắt lỗi này.

## 4 | Làm eval cho SongHanzi
Sản phẩm có người dùng thật là lợi thế lớn. Giờ cần chứng minh AI trong đó đáng tin.

### Kế hoạch 4 giờ
1. Lấy 50 câu tiếng Trung đã có trong app: 20 câu dễ, 20 câu có thành ngữ hoặc khẩu ngữ, 10 câu dễ hiểu nhầm.
2. Với mỗi câu, chấm bốn câu hỏi có/không:
   - Dịch đúng nghĩa cả câu không?
   - Pinyin đúng cả thanh điệu và chữ đa âm không?
   - Ngữ pháp giải thích có đúng không?
   - Có bịa thêm sắc thái không có trong câu không?
3. Nhờ một người giỏi tiếng Trung chấm. Bạn chấm riêng rồi so, xem mình có nhìn sót không.
4. Sửa nhóm lỗi lớn nhất, chạy lại.

### Phần pinyin chấm được bằng code
So với một thư viện hoặc từ điển, và rà tay các chữ đa âm như 行, 长, 了. Thư viện cũng sai được ở chữ đa âm, nên chỗ khác nhau là chỗ cần người xem.

### Kể lại thế nào
> "Tôi đo phần giải thích bằng AI trên 50 câu. Lỗi nhiều nhất là chữ đa âm. Tôi thêm bước đối chiếu từ điển, lỗi giảm từ X xuống Y."

Thay X và Y bằng số của bạn. Nếu số xấu, vẫn kể được: nó cho thấy bạn dám đo.

**Tự thử:** gắn nút "giải thích này sai" vào app. Mỗi lần bấm là một ca mới cho bộ eval.
