"""요구사항 추적 검사(SWR-018, SWR-019, SWR-023).

검사 내용:
- 모든 PR(항상 실패 처리)
  - 상위 링크 없는 SWR(파생 제외), SWR로 내려가지 않은 STK·C·L
  - 존재하지 않는 요구사항 ID를 가리키는 테스트(@see), 요구사항 ID가 없는 테스트
  - 기준선 뒤 바뀐 항목·의심 링크(Doorstop 보고) → 영향받는 테스트 목록을 보고하고 실패
- release PR(--release, 실패 처리) / 그 밖의 PR(경고만)
  - 검증 방법에 T가 있는데 자동 테스트도 수동 시험 통과 기록도 없는 SWR
  - 검증 방법에 I가 있는데 인스펙션 통과 기록이 없는 SWR
  - 필수 산출물 목록(docs/process/artifacts.md)의 파일과 '승인 기록' 절(SWR-023)

- 배포 뒤(--post-release, 실패 처리)
  - verify_stage가 post-release인 SWR만 위 시험·인스펙션 기록 조건으로 검사한다(CR-001)

사용: python3 tools/trace_check.py [--release | --post-release]
"""
from __future__ import annotations

import re
import subprocess
import sys

import yaml

from testlib import ROOT, all_tests

REQ_ID = re.compile(r"\b(?:STK|SWR|C|L)-\d{2,3}\b")
SWR_ID = re.compile(r"\bSWR-\d{3}\b")


def load_items(doc: str) -> dict[str, dict]:
    items = {}
    for path in sorted((ROOT / "reqs" / doc).glob("*.md")):
        front = path.read_text(encoding="utf-8").split("---\n", 2)[1]
        data = yaml.safe_load(front)
        data["links"] = [next(iter(link)) for link in data.get("links") or []]
        items[path.stem] = data
    return items


def manual_refs(path: str = "docs/verification/manual-tests.md") -> dict[str, list[str]]:
    """수동 시험 기록의 요구사항 → ST ID(결과와 무관하게 영향 분석용)."""
    refs: dict[str, list[str]] = {}
    file = ROOT / path
    for line in file.read_text(encoding="utf-8").splitlines() if file.exists() else []:
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) > 1 and cells[0].startswith("ST-"):
            for uid in SWR_ID.findall(cells[1]):
                refs.setdefault(uid, []).append(f"수동 {cells[0]}")
    return refs


def passed_rows(path: str, column: int) -> set[str]:
    """Markdown 표에서 결과 열이 '통과'인 행의 ID(column번째 칸)를 모은다."""
    rows = set()
    file = ROOT / path
    if file.exists():
        for line in file.read_text(encoding="utf-8").splitlines():
            cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
            verdict = re.split(r"[:：]", cells[-1], maxsplit=1)[0].strip() if cells else ""
            if len(cells) > column and verdict == "통과":  # '통과(부분)' 등은 통과가 아니다(CR-002)
                rows.update(SWR_ID.findall(cells[column]))
    return rows


def system_tested(tests: list[dict]) -> set[str]:
    """@test ID가 ST-로 시작하는 자동 테스트가 가리키는 SWR(시스템 시험 증거, CR-002 뒤 리뷰 R-06)."""
    found: set[str] = set()
    for test in tests:
        tid = re.search(r"@test\s+(ST-\S+)", test["doc"])
        see = re.search(r"@see(.*)", test["doc"])
        if tid and see:
            found.update(SWR_ID.findall(see.group(1)))
    return found


def doorstop_changed() -> set[str]:
    """Doorstop이 보고한 '검토되지 않은 변경'과 '의심 링크'가 있는 항목 ID."""
    out = subprocess.run(["doorstop"], cwd=ROOT, capture_output=True, text=True)
    changed = set()
    for line in (out.stdout + out.stderr).splitlines():
        if "unreviewed changes" in line or "suspect link" in line:
            changed.update(REQ_ID.findall(line))
    return changed


def artifact_problems() -> list[str]:
    listing = ROOT / "docs/process/artifacts.md"
    problems = [] if listing.exists() else ["필수 산출물 목록 docs/process/artifacts.md 없음"]
    paths = re.findall(r"`([^`]+\.md)`", listing.read_text(encoding="utf-8")) if listing.exists() else []
    for rel in paths:
        file = ROOT / rel
        text = file.read_text(encoding="utf-8") if file.exists() else ""
        heading = re.search(r"^##\s+(?:\d+\.\s*)?승인 기록\s*$", text, re.M)
        section = text[heading.end():] if heading else ""
        if not file.exists():
            problems.append(f"산출물 없음: {rel}")
        elif not re.search(r"\d{4}-\d{2}-\d{2}.*[\"“].+[\"”]", section):
            problems.append(f"승인 기록(날짜와 발언) 없음: {rel}")
    return problems


def main() -> int:
    release = "--release" in sys.argv
    post_release = "--post-release" in sys.argv
    gate = release or post_release
    swr = load_items("swr")
    upper = {**load_items("stk"), **load_items("con"), **load_items("lim")}
    errors: list[str] = []
    gated: list[str] = []

    linked = {parent for item in swr.values() for parent in item["links"]}
    errors += [f"{uid}: 상위 링크 없음(파생 표시도 없음)" for uid, item in swr.items()
               if not item["links"] and not item.get("derived")]
    errors += [f"{uid}: SW 요구사항으로 내려가지 않음" for uid in upper if uid not in linked]

    tests = all_tests()
    tested: dict[str, list[str]] = {}
    for test in tests:
        see = re.search(r"@see(.*)", test["doc"])
        ids = SWR_ID.findall(see.group(1)) if see else []
        where = f"{test['file']}:{test['line']}"
        if not ids:
            errors.append(f"{where}: 요구사항 ID 없는 테스트 '{test['title']}'")
        for uid in ids:
            if uid not in swr:
                errors.append(f"{where}: 없는 요구사항 ID {uid}")
            tested.setdefault(uid, []).append(where)

    for uid, refs in manual_refs().items():
        tested.setdefault(uid, [])
        tested[uid] = tested[uid] + [r for r in refs if r not in tested[uid]]
    changed = doorstop_changed()
    if changed:
        impacted = {uid for uid in swr if uid in changed or set(swr[uid]["links"]) & changed}
        errors.append(f"기준선 뒤 바뀐 항목·의심 링크: {', '.join(sorted(changed))}")
        for uid in sorted(impacted):
            errors.append(f"  영향 {uid}: 테스트 {', '.join(tested.get(uid, ['없음']))}")

    manual = passed_rows("docs/verification/manual-tests.md", 1)
    inspected = passed_rows("docs/verification/inspections.md", 0)
    auto = {uid for uid, refs in tested.items() if any(not r.startswith("수동") for r in refs)}
    system = system_tested(tests)
    for uid, item in swr.items():
        stage_post = item.get("verify_stage") == "post-release"
        if (release and stage_post) or (post_release and not stage_post):
            continue
        methods = str(item.get("verification", ""))
        if "T" in methods and uid not in auto and uid not in manual:
            gated.append(f"{uid}: 시험(T) 기록 없음(자동 테스트·수동 시험 통과 기록 모두 없음)")
        elif gate and "T" in methods and uid not in system and uid not in manual:
            gated.append(f"{uid}: 시스템 시험(ST) 증거 없음(단위·통합 테스트만 있음)")
        if "I" in methods and uid not in inspected:
            gated.append(f"{uid}: 인스펙션 통과 기록 없음")
    if release:
        gated += artifact_problems()

    for line in errors:
        print(f"ERROR {line}")
    for line in gated:
        print(f"{'ERROR' if gate else 'WARN '} {line}")
    print(f"SWR {len(swr)}, 상위 {len(upper)}, 테스트 {len(tests)}, "
          f"오류 {len(errors)}, {'게이트 오류' if gate else '경고'} {len(gated)}")
    return 1 if errors or (gate and gated) else 0


if __name__ == "__main__":
    sys.exit(main())
