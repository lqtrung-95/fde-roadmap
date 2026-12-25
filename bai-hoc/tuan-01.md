# Chặng 1

## 0 | Đọc tin tuyển FDE mà không bị lạc
Đọc 10 tin tuyển giống như đi chợ xem 10 sạp trước khi nấu ăn. Bạn không mua hết. Bạn tìm món nào sạp nào cũng bày.

Tôi đã đọc hộ bốn tin thật (12/2026) và tách ra như sau:

| Nơi tuyển | Kinh nghiệm | Kỹ thuật họ đòi | Đi lại |
|---|---|---|---|
| AI lab, Singapore | từ 5 năm, có làm với khách | frontend và backend mức production, đã triển khai LLM | khoảng 50% |
| AI lab, Mỹ | từ 4 năm, vai trò kỹ thuật có tiếp khách | Python vững, agent, eval, MCP | 25–50% |
| Startup AI, remote quanh Singapore | 3–6 năm | Python, RAG, FastAPI, Docker, Kubernetes, cloud | không ghi |
| Công ty tuyển cho Đông Nam Á | từ 8 năm | Python, vector database, cloud, eval | 30–50% |

**Đọc ra điều gì?** Ba thứ lặp lại ở cả bốn: viết code chạy thật, đã đưa LLM vào sử dụng, và nói chuyện được với khách. Tên framework thì mỗi nơi một kiểu, nên đừng học theo framework.

### Cách phân loại một tin trong 3 phút
1. Tìm động từ. "Build, deploy, write production code" là FDE thật. "Demo, support deal, quota" là sales kỹ thuật.
2. Tìm chữ chỉ kết quả: "own outcomes", "in production".
3. Tách phần bắt buộc và phần "nice to have". Đạt khoảng 60–70% phần bắt buộc là đáng nộp.

### Mẫu bảng để bạn điền
| Yêu cầu | Số tin nhắc | Bằng chứng tôi có | Cách lấp |
|---|---|---|---|
| Python production | 9/10 | chưa có | dự án KYB, chặng 1–6 |
| Làm với khách | 8/10 | làm với đội nội bộ | pilot, chặng 13–17 |
| React, TypeScript | 5/10 | mạnh | giữ, đưa lên đầu CV |

**Tự thử:** tìm thêm 6 tin, điền bảng. Dòng nào nhiều tin nhắc mà cột bằng chứng trống là việc phải ưu tiên.

## 1 | Python cho người đã quen TypeScript
Bạn đã biết lái ô tô. Giờ chỉ đổi sang xe có cần số nằm chỗ khác. Bài này chỉ dạy những chỗ khác nhau.

### Bảng đổi nhanh
| TypeScript | Python |
|---|---|
| `const x = 1` | `x = 1` |
| `null`, `undefined` | `None` |
| `a === b` | `a == b`, còn `a is None` khi so với None |
| `{a: 1}` | `{"a": 1}`, lấy bằng `d["a"]` hoặc `d.get("a")` |
| `arr.map(f)` | `[f(x) for x in arr]` |
| `arr.filter(p)` | `[x for x in arr if p(x)]` |
| `` `Chào ${ten}` `` | `f"Chào {ten}"` |
| `interface` | `class` với dataclass hoặc Pydantic |
| `throw`, `catch` | `raise`, `except` |

Khối lệnh dùng thụt lề, không dùng ngoặc nhọn. Quy ước là 4 dấu cách.

### 1. Hàm và type hints
```python
def tax(amount: int, rate: float = 0.1) -> float:
    return amount * rate

tax(100)             # 10.0
tax(100, rate=0.08)  # gọi theo tên tham số, đọc dễ hơn
```

**Bẫy số 1: giá trị mặc định dùng chung.** Trong TypeScript, `(xs = [])` tạo mảng mới mỗi lần gọi. Python tạo một lần duy nhất.
```python
def add(x, xs=[]):      # SAI
    xs.append(x)
    return xs

add(1)  # [1]
add(2)  # [1, 2]  <- dữ liệu cũ còn lại

def add_ok(x, xs=None):  # ĐÚNG
    xs = [] if xs is None else xs
    xs.append(x)
    return xs
```

### 2. Dataclass: interface có sẵn hàm tạo
```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Company:
    name: str
    tax_code: str
    active: bool = True

c = Company("An Phát", "0312345678")
c.name            # "An Phát"
c == Company("An Phát", "0312345678")   # True, so theo nội dung
```
`frozen=True` giống `readonly`. Khác JavaScript, hai object có cùng nội dung được coi là bằng nhau.

Dùng dataclass cho dữ liệu bên trong. Dữ liệu từ ngoài vào thì dùng Pydantic, vì dataclass không kiểm kiểu.

### 3. Lỗi: bắt đúng loại
```python
try:
    n = int("abc")
except ValueError as err:
    print("không phải số:", err)
```
Đừng viết `except:` trống. Nó nuốt cả lỗi gõ sai tên biến, và bạn sẽ tìm lỗi cả buổi.

### 4. Module
Mỗi file là một module. Thư mục có `__init__.py` là package.
```python
from kyb.clean import clean_row     # file kyb/clean.py
```
Chạy bằng `python -m kyb.cli`, đừng chạy `python kyb/cli.py`, vì cách sau hay báo không tìm thấy package.

Đoạn này hay gặp ở cuối file:
```python
if __name__ == "__main__":
    main()   # chỉ chạy khi gọi trực tiếp, không chạy khi bị import
```

### 5. with: dùng xong tự dọn
```python
with open("a.csv", encoding="utf-8") as f:
    text = f.read()
# tới đây file đã đóng, kể cả khi có lỗi ở trên
```
Giống `try…finally` viết gọn. Bạn sẽ gặp lại với database.

### 6. Generator: lấy từng món một
```python
def lines(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            yield line.strip()
```
Giống `function*`. File 10 GB vẫn đọc được vì mỗi lúc chỉ giữ một dòng.

### 7. asyncio
```python
import asyncio

async def load(i: int) -> int:
    await asyncio.sleep(1)
    return i

async def main():
    print(await asyncio.gather(load(1), load(2), load(3)))

asyncio.run(main())   # [1, 2, 3] sau khoảng 1 giây
```
Ba điểm khác JavaScript: phải tự khởi động bằng `asyncio.run`, gọi `load(1)` mà không await thì không chạy, và `time.sleep` làm đứng cả chương trình.

**Tự thử, không nhìn lại bài:** viết dataclass `Invoice(id, amount)`, một hàm nhận danh sách và trả tổng các hoá đơn trên 1 triệu, ném `ValueError` nếu có số âm. Làm được trong 15 phút thì bạn có thể bỏ qua phần ôn Python của chặng này.

## 2 | Dựng repo Python có test và CI
Bốn công cụ, đổi ra thứ bạn đã biết:

| Python | Giống |
|---|---|
| uv | npm và nvm gộp lại |
| ruff | ESLint và Prettier |
| pytest | Vitest |
| pyproject.toml | package.json |

### Tạo dự án
```bash
uv init --package kyb-lab && cd kyb-lab
rm -rf src && mkdir -p kyb tests && touch kyb/__init__.py
uv add fastapi "uvicorn[standard]" httpx pyjwt python-multipart "psycopg[binary,pool]" anthropic pypdf mcp
uv add --dev pytest ruff
```
Sau đó thay nội dung `pyproject.toml` bằng bản dưới. Giữ nguyên các dòng phiên bản mà uv đã ghi trong `dependencies` của bạn.
```toml file=pyproject.toml
[project]
name = "kyb-lab"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
  "fastapi", "uvicorn[standard]", "httpx", "pyjwt", "python-multipart",
  "psycopg[binary,pool]", "anthropic", "pypdf", "mcp>=2",
]

[dependency-groups]
dev = ["pytest", "ruff"]

[tool.uv]
package = false

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]

[tool.ruff]
line-length = 100

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP"]
```
`package = false` nói với uv đây là ứng dụng, không phải thư viện để phát hành. `pythonpath` giúp test tìm thấy thư mục `kyb`.

### Bốn lệnh dùng mỗi ngày
```bash
uv run pytest -q          # chạy test
uv run ruff check --fix . # tìm lỗi
uv run ruff format .      # định dạng
uv sync                   # cài đúng theo lockfile
```

### CI
```yaml file=.github/workflows/ci.yml
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --locked
      - run: uv run ruff check .
      - run: uv run pytest -q
```
`--locked` làm CI báo lỗi nếu ai đó sửa thư viện mà quên cập nhật lockfile.

**Tự thử:** cố tình viết một test sai, push, xem CI đỏ. Sửa rồi push lại. Bạn cần thấy nó đỏ một lần để tin rằng nó có canh gác.

## 3 | Viết CLI làm sạch CSV
Bài toán: khách gửi file danh sách công ty. Có dòng thiếu tên, có dòng doanh thu ghi "1.250.000 đ", có dòng ghi "không rõ".

Nguyên tắc: **dòng hỏng không làm hỏng cả file, và không dòng nào biến mất trong im lặng.**

### Tách phần tính toán khỏi phần đọc file
Phần tính toán là hàm thuần, test rất dễ. Phần đọc ghi file để mỏng.
```python file=kyb/clean.py
import re


class CleanError(ValueError):
    """Dòng dữ liệu không dùng được, kèm lý do đọc hiểu được."""


def parse_revenue(raw: str) -> int:
    text = raw.lower().replace("đ", "").replace("vnd", "").strip()
    # chấp nhận 1250000 hoặc 1.250.000, không chấp nhận 1.25 hay 1.250,5
    if not re.fullmatch(r"[0-9]+|[0-9]{1,3}(\.[0-9]{3})+", text):
        raise CleanError(f"doanh thu không đọc được: {raw!r}")
    return int(text.replace(".", ""))


def clean_row(row: dict[str, str | None]) -> dict[str, str | int]:
    name = " ".join((row.get("name") or "").split())
    if not name:
        raise CleanError("thiếu tên")
    tax_code = (row.get("tax_code") or "").strip()
    if not re.fullmatch(r"[0-9]{10}", tax_code):
        raise CleanError(f"mã số thuế sai: {tax_code!r}")
    return {
        "name": name,
        "tax_code": tax_code,
        "revenue": parse_revenue(row.get("revenue") or ""),
    }
```
Chú ý `" ".join(x.split())`: cắt theo khoảng trắng rồi nối lại, nên vừa bỏ đầu đuôi vừa gộp dấu cách thừa ở giữa.

```python file=kyb/cli.py
import argparse
import csv
import json
import sys
from pathlib import Path

from kyb.clean import CleanError, clean_row


def run(source: Path, target: Path) -> tuple[int, list[str]]:
    good, errors = [], []
    # utf-8-sig bỏ ký tự lạ mà Excel chèn ở đầu file
    with source.open(encoding="utf-8-sig", newline="") as f:
        for line, row in enumerate(csv.DictReader(f), start=2):
            try:
                good.append(clean_row(row))
            except CleanError as err:
                errors.append(f"dòng {line}: {err}")
    target.write_text(json.dumps(good, ensure_ascii=False, indent=2), encoding="utf-8")
    return len(good), errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Làm sạch danh sách công ty")
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args(argv)
    ok, errors = run(args.source, args.target)
    print(f"dùng được {ok} dòng, bỏ {len(errors)} dòng")
    for err in errors:
        print(err, file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### Test
```python file=tests/test_clean.py
import json

import pytest

from kyb.clean import CleanError, clean_row, parse_revenue
from kyb.cli import main


@pytest.mark.parametrize(
    ("raw", "expected"),
    [("1.250.000 đ", 1_250_000), ("500", 500), ("0", 0), ("12.000 VND", 12_000)],
)
def test_parse_revenue(raw, expected):
    assert parse_revenue(raw) == expected


@pytest.mark.parametrize("raw", ["", "không rõ", "1.25", "-5", "1.250,5"])
def test_bad_revenue(raw):
    with pytest.raises(CleanError):
        parse_revenue(raw)


def test_clean_row_trims_spaces():
    row = {"name": "  Công ty   A ", "tax_code": "0312345678", "revenue": "10"}
    assert clean_row(row)["name"] == "Công ty A"


def test_cli_keeps_good_rows(tmp_path):
    src, dst = tmp_path / "a.csv", tmp_path / "a.json"
    src.write_text(
        "name,tax_code,revenue\nA,0312345678,1.000\n,0312345678,5\nB,12,5\n", encoding="utf-8"
    )
    assert main([str(src), str(dst)]) == 1
    assert [r["name"] for r in json.loads(dst.read_text(encoding="utf-8"))] == ["A"]
```
`parametrize` giống `test.each`. `tmp_path` là thư mục tạm pytest tự tạo và tự dọn.

**Vì sao mã thoát là 1 khi có dòng lỗi?** Để script khác biết có vấn đề. Người chạy tự động không đọc chữ trên màn hình.

**Tự thử:** khách nói "mã số thuế có thể có đuôi -001". Viết test trước, thấy nó đỏ, rồi mới sửa code.

## 4 | Năm bài luyện tay
Làm mỗi bài trong 15 phút, sau đó so với gợi ý.

1. Đếm từ xuất hiện nhiều nhất trong một đoạn văn, bỏ dấu câu. Gợi ý: `re.findall(r"\w+", text.lower())` và `collections.Counter`.
2. Gộp hai danh sách theo mã số thuế, bản sau ghi đè bản trước. Gợi ý: dựng `{row["tax_code"]: row}` lần lượt từ hai danh sách.
3. Đọc file log, in 3 địa chỉ IP gọi nhiều nhất, không nạp cả file vào bộ nhớ. Gợi ý: lặp qua `f` và cộng vào `Counter`.
4. Chia danh sách thành nhóm 100 phần tử. Gợi ý: `itertools.batched(items, 100)`.
5. Kiểm một chuỗi ngoặc `([{}])` có đóng đúng không. Gợi ý: dùng list làm ngăn xếp, gặp ngoặc đóng thì `pop` và so.

Bài 1 mẫu:
```python
import re
from collections import Counter

def top_words(text: str, n: int = 3) -> list[tuple[str, int]]:
    return Counter(re.findall(r"\w+", text.lower())).most_common(n)

top_words("Mèo ăn cá. Mèo ngủ.", 1)   # [("mèo", 2)]
```
