"""모든 테스트 함수 앞에 공통 규약 9절 주석(@test, @brief, @par 입력, @par 절차, @par 예상 출력, @see)이 있는지 검사한다.

종료 코드 1: 누락이 있음. 추적: SWR-016, docs/process/quality-gates.md
"""
from __future__ import annotations

import sys

from testlib import all_tests

REQUIRED = ("@test", "@brief", "@par 입력", "@par 절차", "@par 예상 출력", "@see")


def main() -> int:
    tests = all_tests()
    problems = [(t, [tag for tag in REQUIRED if tag not in t["doc"]]) for t in tests]
    problems = [(t, missing) for t, missing in problems if missing]
    for test, missing in problems:
        print(f"{test['file']}:{test['line']} '{test['title']}' 주석 누락: {', '.join(missing)}")
    print(f"테스트 {len(tests)}개, 주석 누락 {len(problems)}개")
    return 1 if problems or not tests else 0


if __name__ == "__main__":
    sys.exit(main())
