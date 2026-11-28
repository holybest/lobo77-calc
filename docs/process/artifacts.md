# 필수 산출물 목록 (SWR-023)

release 브랜치에서 main으로 가는 PR에서 아래 파일이 모두 있고, 각 파일의 `## 승인 기록` 절에 날짜와 승인 발언이 있어야 한다(`tools/trace_check.py --release`).

| 단계 | 산출물 |
|---|---|
| v1 | `docs/requirements/stakeholder.md` |
| v2 | `docs/requirements/software.md` |
| v3 | `docs/architecture/architecture.md` |
| v4 | `docs/design/detailed-design.md` |
| v6 | `docs/verification/unit-test-report.md` |
| v7 | `docs/verification/integration-test-report.md` |
| v8 | `docs/verification/system-test-report.md` |
| v9 | `docs/verification/acceptance-report.md` |

- v5(구현)의 산출물은 코드와 PR 기록이다. 각 PR의 CI 통과로 확인한다.
