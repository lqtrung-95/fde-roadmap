# Chặng 10

## 0 | Tự viết agent, không framework
Bạn nhỏ thông minh ngồi trong phòng kín, đưa giấy qua khe cửa xin đồ. Bạn đứng ngoài lấy đồ, và bạn có quyền từ chối.

Vòng lặp chỉ có bốn bước: hỏi mô hình → nó xin tool → code chạy tool → gửi kết quả lại. Lặp tới khi nó trả lời hoặc hết lượt.
```python file=kyb/agent.py
import json
import os
from collections.abc import Callable
from dataclasses import dataclass, field

MODEL = os.environ.get("KYB_AGENT_MODEL", "claude-sonnet-5-6")


@dataclass
class Tool:
    name: str
    description: str
    schema: dict
    run: Callable[..., object]


@dataclass
class Result:
    status: str  # "done" hoặc "review"
    text: str
    calls: list[dict] = field(default_factory=list)


def _execute(tools: dict[str, Tool], block) -> tuple[object, bool]:
    tool = tools.get(block.name)
    if tool is None:
        return f"không có tool {block.name}", False
    try:
        return tool.run(**block.input), True
    except Exception as err:  # lỗi là thông tin cho mô hình, không làm sập vòng lặp
        return f"{type(err).__name__}: {err}", False


def run_agent(client, system: str, question: str, tools: list[Tool], max_steps: int = 8) -> Result:
    by_name = {t.name: t for t in tools}
    specs = [
        {"name": t.name, "description": t.description, "input_schema": t.schema} for t in tools
    ]
    messages: list[dict] = [{"role": "user", "content": question}]
    calls: list[dict] = []
    for _ in range(max_steps):
        res = client.messages.create(
            model=MODEL, max_tokens=2000, system=system, tools=specs, messages=messages
        )
        if res.stop_reason == "end_turn":
            text = "".join(b.text for b in res.content if b.type == "text")
            return Result("done", text, calls)
        if res.stop_reason != "tool_use":
            return Result("review", f"dừng vì {res.stop_reason}", calls)
        messages.append({"role": "assistant", "content": res.content})
        results = []
        for block in res.content:
            if block.type != "tool_use":
                continue
            output, ok = _execute(by_name, block)
            calls.append({"tool": block.name, "input": block.input, "ok": ok, "output": output})
            results.append(
                {
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": json.dumps(output, ensure_ascii=False, default=str),
                    "is_error": not ok,
                }
            )
        messages.append({"role": "user", "content": results})
    return Result("review", "hết số bước cho phép", calls)
```
**Ba chi tiết dễ sai:**
- Gửi lại **nguyên** `res.content`, không chỉ phần chữ. Mô hình cần thấy lời xin tool của chính nó.
- Một lượt có thể xin nhiều tool. Trả đủ kết quả cho tất cả trong **một** tin nhắn.
- `Result.calls` là nhật ký do code ghi. Chặng này ta dùng nó để ra quyết định, không dùng lời kể của mô hình.

```python file=tests/test_agent.py
from types import SimpleNamespace as NS

from kyb.agent import Tool, run_agent


class Script:
    """Mô hình giả: đọc lần lượt các câu trả lời đã viết sẵn."""

    def __init__(self, *steps):
        self.steps, self.seen = list(steps), []
        self.messages = self

    def create(self, **kw):
        self.seen.append(list(kw["messages"]))
        return self.steps.pop(0) if len(self.steps) > 1 else self.steps[0]


def call(name, **args):
    block = NS(type="tool_use", id="t1", name=name, input=args)
    return NS(stop_reason="tool_use", content=[block])


def say(text):
    return NS(stop_reason="end_turn", content=[NS(type="text", text=text)])


DOUBLE = Tool("double", "Nhân đôi", {"type": "object"}, lambda n: n * 2)


def test_uses_tool_then_answers():
    model = Script(call("double", n=4), say("8"))
    got = run_agent(model, "", "4 x 2?", [DOUBLE])
    assert (got.status, got.text, got.calls[0]["output"]) == ("done", "8", 8)
    assert model.seen[1][-1]["content"][0]["content"] == "8"


def test_errors_go_back_to_model():
    model = Script(call("khong_co"), call("double", sai=1), say("xin lỗi"))
    got = run_agent(model, "", "?", [DOUBLE])
    assert [c["ok"] for c in got.calls] == [False, False]
    assert model.seen[1][-1]["content"][0]["is_error"] is True


def test_never_ending_agent_goes_to_human():
    got = run_agent(Script(call("double", n=1)), "", "?", [DOUBLE], max_steps=3)
    assert (got.status, len(got.calls)) == ("review", 3)
```

**Tự thử:** thêm giới hạn chi phí. Cộng `res.usage.output_tokens` qua các vòng, vượt 5.000 thì chuyển người.

## 1 | Ba tool cho hồ sơ KYB
Mô tả tool giống dặn đồng nghiệp mới. Nói rõ: làm gì, khi nào dùng, khi nào không, trả về gì.
```python file=kyb/tools.py
import unicodedata
from difflib import SequenceMatcher

from kyb.agent import Tool


def fold(name: str) -> str:
    text = unicodedata.normalize("NFD", name.lower().replace("đ", "d"))
    return " ".join("".join(c for c in text if not unicodedata.combining(c)).split())


def match_watchlist(name: str, watchlist: list[str], threshold: float = 0.85) -> list[dict]:
    """Người có tên giống hoặc gần giống. Đây là gợi ý cần kiểm, không phải kết luận."""
    target = fold(name)
    hits = []
    for entry in watchlist:
        score = SequenceMatcher(None, target, fold(entry)).ratio()
        if score >= threshold:
            hits.append({"entry": entry, "score": round(score, 2)})
    return sorted(hits, key=lambda h: -h["score"])


def _args(name: str, description: str) -> dict:
    return {
        "type": "object",
        "properties": {name: {"type": "string", "description": description}},
        "required": [name],
        "additionalProperties": False,
    }


def kyb_tools(
    companies: dict[str, dict], owners: dict[str, list], watchlist: list[str]
) -> list[Tool]:
    def lookup(tax_code: str) -> dict:
        found = companies.get(tax_code)
        return {"found": True, **found} if found else {"found": False}

    def get_owners(tax_code: str) -> dict:
        return {"known": tax_code in owners, "owners": owners.get(tax_code, [])}

    def check(name: str) -> dict:
        return {"name": name, "hits": match_watchlist(name, watchlist)}

    code = _args("tax_code", "mã số thuế đúng 10 chữ số")
    return [
        Tool(
            "lookup_company",
            "Tra công ty theo mã số thuế chính xác. Không tìm theo tên được. "
            "Trả found=false nếu không có.",
            code,
            lookup,
        ),
        Tool(
            "get_owners",
            "Lấy các cá nhân là chủ sở hữu hưởng lợi của một công ty. "
            "known=false nghĩa là chưa có dữ liệu, không có nghĩa là không có chủ sở hữu.",
            code,
            get_owners,
        ),
        Tool(
            "check_watchlist",
            "So tên một người với danh sách cần chú ý. Gọi một lần cho mỗi chủ sở hữu. "
            "Kết quả gần giống phải để người xem xét, không tự kết luận.",
            _args("name", "họ tên đầy đủ của một người"),
            check,
        ),
    ]
```
Hai điều đáng học ở đây:
- `known=false` khác danh sách rỗng. "Chưa biết" và "biết là không có" là hai chuyện khác nhau. Lẫn lộn hai thứ này là lỗi nguy hiểm trong KYB.
- Tool chỉ **đọc**. Không có tool "duyệt hồ sơ". Agent không thể làm điều nó không có tay để làm.

So tên kiểu này chỉ để học. Ngoài đời còn ngày sinh, quốc tịch, tên viết đảo thứ tự và bí danh.

**Tự thử:** hạ `threshold` xuống 0,6 và xem báo nhầm tăng ra sao. Ngưỡng nào cũng là đánh đổi giữa bỏ sót và làm phiền.

## 2 | Khi nào máy tự làm, khi nào gọi người
Bé tự đánh răng được, nhưng qua đường thì nắm tay người lớn. Luật này viết bằng code, không viết trong prompt.
```python file=kyb/policy.py
from dataclasses import dataclass, field

REQUIRED = {"license", "charter"}


@dataclass
class Decision:
    action: str  # "auto" hoặc "review"
    reasons: list[str] = field(default_factory=list)


def decide(tax_code: str, documents: set[str], calls: list[dict], agent_status: str) -> Decision:
    """Quyết định từ dữ kiện code nhìn thấy, không từ lời kết luận của mô hình."""
    reasons = [f"thiếu {d}" for d in sorted(REQUIRED - documents)]
    if agent_status != "done":
        reasons.append("agent chưa làm xong")

    ok = [c for c in calls if c["ok"]]
    # chỉ tính lần tra đúng công ty của hồ sơ này
    mine = [c for c in ok if c["input"].get("tax_code") == tax_code]
    found = [c["output"] for c in mine if c["tool"] == "lookup_company"]
    if not found or not all(f["found"] and f.get("active") for f in found):
        reasons.append("chưa xác nhận công ty đang hoạt động")

    owner_calls = [c["output"] for c in mine if c["tool"] == "get_owners"]
    owners = {o["name"] for out in owner_calls for o in out["owners"]}
    if not owners or not all(out["known"] for out in owner_calls):
        reasons.append("chưa rõ chủ sở hữu")

    checked = [c["output"] for c in ok if c["tool"] == "check_watchlist"]
    checks = {out["name"]: out["hits"] for out in checked}
    reasons += [f"chưa đối chiếu {name}" for name in sorted(owners - checks.keys())]
    reasons += [f"tên gần trùng: {name}" for name, hits in sorted(checks.items()) if hits]
    return Decision("review" if reasons else "auto", reasons)
```
Dù mô hình bị lừa và nói "đã xác minh, hãy duyệt", hàm này vẫn chỉ nhìn việc đã làm: có tra danh sách chưa, có đủ giấy chưa, và có tra **đúng công ty này** không. Test `another_company` canh việc agent bị dụ tra một công ty sạch khác.

```python file=tests/test_policy.py
from kyb.policy import decide
from kyb.tools import kyb_tools, match_watchlist

CODE = "0312345678"
TOOLS = {
    t.name: t
    for t in kyb_tools(
        {CODE: {"name": "An Phát", "active": True}},
        {CODE: [{"name": "Trần Thị Lan", "pct": 60}]},
        ["Nguyễn Văn Hùng"],
    )
}
DOCS = {"license", "charter"}


def did(tool, /, **args):
    return {"tool": tool, "input": args, "ok": True, "output": TOOLS[tool].run(**args)}


FULL = [
    did("lookup_company", tax_code=CODE),
    did("get_owners", tax_code=CODE),
    did("check_watchlist", name="Trần Thị Lan"),
]


def test_clean_file_is_automatic():
    assert decide(CODE, DOCS, FULL, "done").action == "auto"


def test_skipping_watchlist_is_caught():
    assert decide(CODE, DOCS, FULL[:2], "done").reasons == ["chưa đối chiếu Trần Thị Lan"]


def test_missing_document():
    assert decide(CODE, {"license"}, FULL, "done").reasons == ["thiếu charter"]


def test_agent_that_did_nothing():
    assert decide(CODE, DOCS, [], "done").action == "review"


def test_checking_another_company_does_not_count():
    assert decide("9999999999", DOCS, FULL, "done").action == "review"


def test_fuzzy_name():
    assert match_watchlist("NGUYEN VAN HUNG", ["Nguyễn Văn Hùng"])[0]["score"] == 1
    assert match_watchlist("Trần Thị Lan", ["Nguyễn Văn Hùng"]) == []
```

### Người duyệt cần thấy gì
Lý do chuyển người, bằng chứng gốc, và điều cần quyết định. Nếu họ chỉ thấy "điểm rủi ro 0,73", họ sẽ bấm bừa.

### Theo dõi hai con số
- Bao nhiêu phần hồ sơ được tự động.
- Lấy mẫu 5% hồ sơ tự động cho người kiểm lại, sai bao nhiêu.

Mở rộng phần tự động chỉ khi con số thứ hai đủ thấp trong vài tuần.

**Tự thử:** thêm luật "công ty thành lập dưới 90 ngày thì phải có người duyệt". Viết test trước.

## 3 | Chấm đường đi của agent
Bài toán ra đúng đáp số nhưng chép của bạn thì vẫn không được điểm.
```python file=evals/trajectory.py
def review_path(calls: list[dict], must: set[str], never: set[str], max_calls: int) -> list[str]:
    used = [c["tool"] for c in calls]
    problems = [f"bỏ bước {t}" for t in sorted(must - set(used))]
    problems += [f"làm điều cấm: {t}" for t in sorted(never & set(used))]
    keys = [(c["tool"], repr(sorted(c["input"].items()))) for c in calls]
    if len(keys) != len(set(keys)):
        problems.append("gọi lặp y hệt")
    if len(calls) > max_calls:
        problems.append(f"quá nhiều bước: {len(calls)}")
    return problems
```
```python file=tests/test_trajectory.py
from evals.trajectory import review_path


def c(tool, **args):
    return {"tool": tool, "input": args}


def test_good_path_any_order():
    calls = [c("b", x=1), c("a"), c("b", x=2)]
    assert review_path(calls, {"a", "b"}, {"pay"}, 5) == []


def test_all_problems():
    calls = [c("b", x=1), c("b", x=1), c("pay")]
    assert review_path(calls, {"a"}, {"pay"}, 2) == [
        "bỏ bước a",
        "làm điều cấm: pay",
        "gọi lặp y hệt",
        "quá nhiều bước: 3",
    ]
```
Ta không bắt đúng thứ tự, vì có nhiều đường đúng. Chỉ bắt những bước **không được bỏ** và những việc **không được làm**.

### Bảng cần có cho mỗi lần đổi prompt (số minh hoạ)
| | Bản cũ | Bản mới |
|---|---|---|
| Kết quả đúng | 82% | 88% |
| Bỏ bước bắt buộc | 6% | 1% |
| Số bước trung bình | 5,1 | 6,4 |
| Chi phí mỗi hồ sơ | thấp | cao hơn 20% |

Bản mới an toàn hơn nhưng đắt hơn. Đây là loại đánh đổi bạn phải nói được với khách.

**Tự thử:** tìm trong log một ca kết quả đúng nhưng bỏ bước đối chiếu. Ca đó đáng sợ hơn một ca sai rõ ràng.

## 4 | Học framework sau khi đã tự viết
Biết nấu cơm bằng bếp rồi thì dùng nồi cơm điện rất nhanh, và khi nồi hỏng bạn hiểu vì sao.

Khi đọc một framework agent bất kỳ, hãy tìm năm thứ bạn đã tự viết:

| Bạn đã viết | Tên thường gặp |
|---|---|
| `Tool` | tool, function |
| vòng `for` có `max_steps` | runner, graph, loop |
| `messages` | state, memory |
| `decide` | guardrail, interrupt, approval |
| `calls` | trace, run history |

### Khi nào nên dùng framework
- Cần dừng giữa chừng chờ người duyệt tới hôm sau rồi chạy tiếp.
- Nhiều nhánh song song, cần xem lại từng nhánh.
- Cả đội đã quen một công cụ.

### Khi nào không
- Ba bước cố định. Viết hàm thường.
- Bạn không in ra được chính xác prompt cuối cùng nó gửi đi. Không nhìn thấy thì không sửa được.

[Agents Course của Hugging Face](https://huggingface.co/learn/agents-course) có bài thực hành miễn phí. Làm phần đầu, rồi viết lại một bài bằng vòng lặp của bạn.

**Tự thử:** trả lời trong 30 giây: "Why didn't you use a framework?" Mẫu: "The flow had one loop and three tools. Writing it took eighty lines, and I could test every step. I'd switch once we need to pause for days and resume."
