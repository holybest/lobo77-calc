"""테스트 파일에서 테스트 함수와 바로 앞 주석 블록을 찾는다(test_doc_check, trace_check 공용).

추적: SWR-018, 공통 규약 9절
"""
from __future__ import annotations

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEST_GLOBS = ("tests/**/*.test.ts", "tests/**/*.spec.ts")
_CALL = re.compile(r"^\s*(?:it|test)\(\s*['\"`](?P<title>[^'\"`]+)")


def test_files() -> list[pathlib.Path]:
    files: set[pathlib.Path] = set()
    for pattern in TEST_GLOBS:
        files.update(ROOT.glob(pattern))
    return sorted(files)


def find_tests(path: pathlib.Path) -> list[dict]:
    """파일 안의 테스트마다 {file, line, title, doc}를 돌려준다. doc은 바로 앞 /** */ 블록(없으면 '')."""
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    found = []
    for index, line in enumerate(lines):
        match = _CALL.match(line)
        if match:
            before = "\n".join(lines[:index]).rstrip()
            start = before.rfind("/**")
            doc = before[start + 3 : -2] if start >= 0 and before.endswith("*/") else ""
            found.append({"file": path.relative_to(ROOT).as_posix(), "line": index + 1,
                          "title": match.group("title"), "doc": doc})
    return found


def all_tests() -> list[dict]:
    return [test for path in test_files() for test in find_tests(path)]
