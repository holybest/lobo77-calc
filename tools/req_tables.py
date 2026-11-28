"""Doorstop 요구사항 항목(reqs/)에서 SW 요구사항 명세서의 표를 만든다.

docs/requirements/software.md 안의 생성 구간(<!-- gen:이름 --> ~ <!-- /gen:이름 -->)만 고친다.
사용: python3 tools/req_tables.py          # 파일 갱신
      python3 tools/req_tables.py --check  # 갱신이 필요하면 종료 코드 1 (CI용)
추적: SWR-059
"""
from __future__ import annotations

import pathlib
import re
import sys

import yaml

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRS = ROOT / "docs/requirements/software.md"
TYPES = ["기능", "품질", "제한", "제약"]
ST_HEAD = "\n\n시스템 테스트 개요:\n\n"
IN_HEAD = "\n\n인스펙션 개요:\n\n"


def bullets(text: str) -> list[str]:
    return [line[2:] for line in text.splitlines() if line.startswith("- ")]


def load(doc: str) -> list[dict]:
    """reqs/<doc>/ 아래 항목을 ID 순으로 읽는다."""
    items = []
    for path in sorted((ROOT / "reqs" / doc).glob("*.md")):
        _, front, body = path.read_text(encoding="utf-8").split("---\n", 2)
        item = yaml.safe_load(front)
        item["uid"] = path.stem
        body = body.strip()
        if body.startswith("# "):  # Doorstop markdown 형식: 첫 줄 '# 제목'이 header
            item["header"], _, body = body[2:].partition("\n\n")
        body, _, insp = body.partition(IN_HEAD)
        item["text"], _, st = body.partition(ST_HEAD)
        item["st_lines"] = bullets(st)
        item["st"] = [line.split(" ", 1)[0] for line in item["st_lines"]]
        item["insp"] = bullets(insp)
        item["parents"] = [next(iter(link)) for link in item.get("links") or []]
        item["path"] = path.relative_to(ROOT).as_posix()
        items.append(item)
    return items


def cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ")


def trace(item: dict) -> str:
    parents = ", ".join(item["parents"])
    if item.get("rationale"):
        item["rationale"] = cell(str(item["rationale"]).strip())
    if item.get("rationale"):
        label = "근거" if item["parents"] else "파생"
        return f"{parents} ({label}: {item['rationale']})" if parents else f"파생: {item['rationale']}"
    return parents


def req_section(swr: list[dict], typ: str) -> str:
    out = []
    for s in [s for s in swr if s["type"] == typ]:
        lines = [f"#### {s['uid']} {s['header']}", "",
                 f"- 유형: {s['type']}" + (f" — {s['quality']}" if s.get("quality") else ""),
                 f"- 요구사항: {s['text']}",
                 f"- 추적: {trace(s)}",
                 f"- 우선순위: {s['priority']} / 등급: {s['grade']} / 검증 방법: {s['verification']} / 상태: {s['status']}"]
        if s["st_lines"]:
            lines.append("- 시스템 테스트 개요:")
            lines += [f"  - {line}" for line in s["st_lines"]]
        if s["insp"]:
            lines.append(f"- 인스펙션 개요: {' '.join(s['insp'])}")
        lines.append(f"- 항목 파일: [{s['path']}](../../{s['path']})")
        out.append("\n".join(lines) + "\n")
    return "\n".join(out)


def verification(swr: list[dict]) -> str:
    out = ["| SW 요구사항 | 유형 | 등급 | 검증 방법 | 시스템 테스트 | 인스펙션 | 상태 |", "|---|---|---|---|---|---|---|"]
    out += [f"| {s['uid']} | {s['type']} | {s['grade']} | {s['verification']} | {', '.join(s['st']) or '—'} | "
            f"{'있음' if s['insp'] else '—'} | {s['status']} |" for s in swr]
    return "\n".join(out)


def expand_numbers(text: str) -> list[str]:
    """'001, 016~023, 030' 같은 SWR 번호 표기를 세 자리 번호 목록으로 펼친다(범위는 ~ 또는 -)."""
    numbers: list[str] = []
    for start, end in re.findall(r"\b(\d{3})(?:\s*[~\-]\s*(\d{3}))?\b", text):
        last = int(end) if end else int(start)
        numbers += [f"{n:03d}" for n in range(int(start), last + 1)]
    return numbers


def allocation() -> dict[str, list[str]]:
    """아키텍처 기술서 4장 표에서 SWR → 컴포넌트 할당을 읽는다."""
    table: dict[str, list[str]] = {}
    path = ROOT / "docs/architecture/architecture.md"
    text = path.read_text(encoding="utf-8") if path.exists() else ""
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 3 and cells[0].startswith("CMP-"):
            for num in expand_numbers(cells[2]):
                table.setdefault(f"SWR-{num}", []).append(cells[0])
    return table


def code_refs() -> dict[str, list[str]]:
    """src/ 파일 머리 '추적:' 주석의 SWR 번호 → 파일."""
    refs: dict[str, list[str]] = {}
    for path in sorted((ROOT / "src").rglob("*.ts")):
        head = "\n".join(path.read_text(encoding="utf-8").splitlines()[:6])
        for line in [l for l in head.splitlines() if "추적:" in l]:
            for num in re.findall(r"\b(\d{3})\b", line):
                refs.setdefault(f"SWR-{num}", []).append(path.relative_to(ROOT / "src").as_posix())
    return refs


def test_refs() -> dict[str, dict[str, set[str]]]:
    """테스트 주석의 @test ID와 @see → SWR별 {UT, IT, ST, DD}."""
    sys.path.insert(0, str(ROOT / "tools"))
    from testlib import all_tests  # noqa: E402

    refs: dict[str, dict[str, set[str]]] = {}
    for test in all_tests():
        tid = re.search(r"@test\s+(\S+)", test["doc"])
        see = re.search(r"@see(.*)", test["doc"])
        if not (tid and see):
            continue
        kind = tid.group(1).split("-")[0]
        for uid in re.findall(r"SWR-\d{3}", see.group(1)):
            slot = refs.setdefault(uid, {"UT": set(), "IT": set(), "ST": set(), "DD": set()})
            if kind in slot:
                slot[kind].add(tid.group(1))
            slot["DD"].update(re.findall(r"DD-[\w.]+", see.group(1)))
    return refs


def joined(values) -> str:
    return ", ".join(sorted(set(values))) if values else ""


def traceability(upper: list[dict], swr: list[dict]) -> str:
    head = ["| 상위 요구사항 | SW 요구사항 | 유형 | 구성요소·인터페이스 (v3) | 상세 설계 (v4) | 코드 (v5) | 단위 테스트 (v6) | 통합 테스트 (v7) | 시스템 테스트 (v8) | 인수 기준 (v9) |",
            "|---|---|---|---|---|---|---|---|---|---|"]
    alloc, code, tests = allocation(), code_refs(), test_refs()

    def row(up: str, s: dict, at: str) -> str:
        t = tests.get(s["uid"], {})
        st = joined(set(s["st"]) | t.get("ST", set())) or "인스펙션"
        return (f"| {up} | {s['uid']} | {s['type']} | {joined(alloc.get(s['uid']))} | {joined(t.get('DD'))} | "
                f"{joined(code.get(s['uid']))} | {joined(t.get('UT'))} | {joined(t.get('IT'))} | {st} | {at} |")

    rows = []
    for u in upper:
        for s in [s for s in swr if u["uid"] in s["parents"]]:
            rows.append(row(u["uid"], s, ", ".join(u.get("at") or []) or "—"))
    for s in [s for s in swr if not s["parents"]]:
        rows.append(row("(파생)", s, "—"))
    return "\n".join(head + rows)


REPORT = ROOT / "docs/verification/system-test-report.md"


def record_rows(path: str) -> dict[str, list[str]]:
    """수동 시험·인스펙션 기록에서 SWR → ['ST-xxx 판정'] (판정은 결과 칸의 ':' 앞)."""
    rows: dict[str, list[str]] = {}
    file = ROOT / path
    for line in file.read_text(encoding="utf-8").splitlines() if file.exists() else []:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 3 or not re.match(r"(ST|SWR)-", cells[0]):
            continue
        verdict = re.split(r"[:：]", cells[-1], maxsplit=1)[0].strip()
        ids = re.findall(r"SWR-\d{3}", cells[1] if cells[0].startswith("ST") else cells[0])
        label = cells[0] if cells[0].startswith("ST") else "인스펙션"
        for uid in ids:
            rows.setdefault(uid, []).append(f"{label} {verdict}")
    return rows


def evidence(swr: list[dict]) -> str:
    """SWR별 검증 증거와 판정(시스템 시험 보고서용)."""
    tests = test_refs()
    manual = record_rows("docs/verification/manual-tests.md")
    insp = record_rows("docs/verification/inspections.md")
    out = ["| SW 요구사항 | 검증 방법 | 자동 시스템 시험 | 단위·통합 | 수동 시험 | 인스펙션 | 판정 |",
           "|---|---|---|---|---|---|---|"]
    for s in swr:
        t = tests.get(s["uid"], {})
        methods = str(s["verification"])
        man, ins = manual.get(s["uid"], []), insp.get(s["uid"], [])
        has_t = bool(t.get("ST")) or any(m.endswith(" 통과") for m in man)
        has_i = any(i.endswith(" 통과") for i in ins)
        ok = ("T" not in methods or has_t) and ("I" not in methods or has_i)
        verdict = "충족" if ok else "증거 부족"
        out.append(f"| {s['uid']} | {methods} | {joined(t.get('ST'))} | {joined(t.get('UT', set()) | t.get('IT', set()))} | "
                   f"{', '.join(man)} | {', '.join(ins)} | {verdict} |")
    return "\n".join(out)


def main() -> int:
    upper = load("stk") + load("con") + load("lim")
    swr = load("swr")
    parts = {f"req-{t}": req_section(swr, t) for t in TYPES}
    parts["verification"] = verification(swr)
    parts["trace"] = traceability(upper, swr)
    stale = []
    targets = [(SRS, parts), (REPORT, {"evidence": evidence(swr)})]
    for path, sections in targets:
        if not path.exists():
            continue
        src = path.read_text(encoding="utf-8")
        new = src
        for name, body in sections.items():
            new = re.sub(rf"(<!-- gen:{name} -->\n).*?(<!-- /gen:{name} -->)",
                         lambda m, body=body: m.group(1) + body + "\n" + m.group(2), new, flags=re.S)
        if new != src:
            stale.append(path.relative_to(ROOT).as_posix())
            if "--check" not in sys.argv:
                path.write_text(new, encoding="utf-8")
    if "--check" in sys.argv and stale:
        print(f"생성 구간이 reqs/·테스트·기록과 다르다: {', '.join(stale)}. python3 tools/req_tables.py를 실행하라.")
    return 1 if "--check" in sys.argv and stale else 0


if __name__ == "__main__":
    sys.exit(main())
