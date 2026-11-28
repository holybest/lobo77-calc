"""검사 도구 단위 테스트. 릴리스 게이트를 좌우하는 판정 로직을 고정한다(리뷰 R-11).

실행: python3 -m unittest discover -s tools/tests -p "test_*.py"
추적: SWR-018, SWR-019, SWR-023, SWR-060
"""
from __future__ import annotations

import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

import commit_check  # noqa: E402
import req_tables  # noqa: E402
import testlib  # noqa: E402
import trace_check  # noqa: E402


class ExpandNumbers(unittest.TestCase):
    """@test UT-tools-001 SWR 번호 범위 펼치기(R-14 회귀). @see SWR-018"""

    def test_ranges_and_lists(self) -> None:
        self.assertEqual(req_tables.expand_numbers("001, 016~018, 030-031"),
                         ["001", "016", "017", "018", "030", "031"])

    def test_plain(self) -> None:
        self.assertEqual(req_tables.expand_numbers("050"), ["050"])


class PassedRows(unittest.TestCase):
    """@test UT-tools-002 기록 표 판정: 정확히 '통과'만 센다(CR-002 회귀). @see SWR-018"""

    def test_only_exact_pass(self) -> None:
        text = "\n".join([
            "| ST | 요구사항 | 환경 | 일시 | 실행자 | 결과 |",
            "| ST-1 | SWR-001 | a | b | c | 통과: 설명 |",
            "| ST-2 | SWR-002 | a | b | c | 통과(부분): 설명 |",
            "| ST-3 | SWR-003 | a | b | c | 실패 |",
            "| ST-4 | SWR-004 | a | b | c | 통과 |",
        ])
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "m.md"
            path.write_text(text, encoding="utf-8")
            old = trace_check.ROOT
            trace_check.ROOT = pathlib.Path(tmp)
            try:
                rows = trace_check.passed_rows("m.md", 1)
            finally:
                trace_check.ROOT = old
        self.assertEqual(rows, {"SWR-001", "SWR-004"})


class DocBlock(unittest.TestCase):
    """@test UT-tools-003 테스트 주석은 바로 앞 블록만 읽는다(주석 파서 결함 회귀). @see SWR-018"""

    def test_second_test_without_doc(self) -> None:
        source = "/**\n * @test A-1\n * @see SWR-001\n */\nit('a', () => {});\nit('b', () => {});\n"
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "x.test.ts"
            path.write_text(source, encoding="utf-8")
            old = testlib.ROOT
            testlib.ROOT = pathlib.Path(tmp)
            try:
                found = testlib.find_tests(path)
            finally:
                testlib.ROOT = old
        self.assertIn("@test A-1", found[0]["doc"])
        self.assertEqual(found[1]["doc"], "")


class TraceId(unittest.TestCase):
    """@test UT-tools-004 커밋 추적 ID 형식. @see SWR-060"""

    def test_ids(self) -> None:
        self.assertTrue(commit_check.TRACE_ID.search("feat: x [SWR-016]"))
        self.assertTrue(commit_check.TRACE_ID.search("fix: y CR-002"))
        self.assertFalse(commit_check.TRACE_ID.search("chore: no id SWR-1"))


if __name__ == "__main__":
    unittest.main()
