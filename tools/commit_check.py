"""PR 범위 커밋 메시지(병합 커밋 제외)와 feature 브랜치 이름에 추적 ID가 있는지 검사한다.

사용: python3 tools/commit_check.py <기준 브랜치 ref>   (예: origin/develop)
브랜치 이름은 환경 변수 GITHUB_HEAD_REF, 없으면 현재 브랜치에서 읽는다.
종료 코드 1: 추적 ID 없음. 추적: SWR-060, SWR-016
"""
from __future__ import annotations

import os
import re
import subprocess
import sys

TRACE_ID = re.compile(r"\b(?:SWR|CR|INC)-\d{3}\b")


def git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout


def main() -> int:
    base = sys.argv[1] if len(sys.argv) > 1 else "origin/develop"
    branch = os.environ.get("GITHUB_HEAD_REF") or git("rev-parse", "--abbrev-ref", "HEAD").strip()
    log = git("log", "--no-merges", "--format=%h%x1f%B%x1e", f"{base}..HEAD")
    bad = []
    for entry in filter(None, (chunk.strip() for chunk in log.split("\x1e"))):
        sha, _, message = entry.partition("\x1f")
        if not TRACE_ID.search(message):
            bad.append(f"커밋 {sha}: 추적 ID 없음 — {message.splitlines()[0] if message else ''}")
    if branch.startswith("feature/") and not TRACE_ID.search(branch):
        bad.append(f"브랜치 {branch}: 추적 ID 없음")
    for line in bad:
        print(line)
    print(f"검사 범위 {base}..HEAD, 브랜치 {branch}, 문제 {len(bad)}건")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
