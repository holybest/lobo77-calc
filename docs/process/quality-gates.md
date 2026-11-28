# 품질 기준 (CI 필수 검사)

- 상태: 승인(2026-11-28 민수님 일괄 승인, ADR-0006). 미결 TBD-06 해소.
- 추적: SWR-016, 018, 019, 023, 060
- 모든 검사는 개발 컨테이너(ADR-0004) 안에서 `npm run ci:<이름>`으로 실행한다. CI와 로컬이 같은 명령을 쓴다.

| 검사 | 도구 | 기준(실패 조건) |
|---|---|---|
| 빌드 | `tsc --noEmit` + `vite build`, 실행 이미지 `docker build` | 하나라도 실패 |
| 형식 | Prettier 3 `--check` | 형식 차이 1건 이상 |
| 린트 | ESLint 9(typescript-eslint) | 오류 1건 이상(경고도 오류로 취급, `--max-warnings 0`) |
| 타입 | `tsc --noEmit`, `strict: true` | 오류 1건 이상 |
| 복잡도·크기 | ESLint `complexity` 10, `max-lines-per-function` 50, `max-lines` 300, `max-params` 3, `max-depth` 3 | 초과 1건 이상 |
| 함수 반환 규칙(v5) | ESLint 사용자 규칙 `local/single-return`(함수당 return 1개, 마지막 문장이어야 함), `@typescript-eslint/explicit-function-return-type`, 반환 타입 `void` 금지(테스트 콜백·이벤트 핸들러 예외) | 위반 1건 이상 |
| 중복 | jscpd(`--min-tokens 50`) | 중복률 3% 초과 |
| 테스트 | Vitest(단위·통합), Playwright(시스템) | 실패 1건 이상 |
| 커버리지 | Vitest v8 커버리지(`src/**`, 조립 파일 `src/main.ts` 제외) | 문장·분기·함수·줄 중 하나라도 100% 미만 |
| 검사 도구 단위 테스트 | Python unittest(`tools/tests`) | 실패 1건 이상 |
| 테스트 주석(공통 규약 9절) | `tools/test_doc_check.py` | 테스트 함수 앞 주석에 `@test`, `@brief`, `@par 입력`, `@par 절차`, `@par 예상 출력`, `@see` 중 하나라도 없음 |
| 커밋 추적 ID | `tools/commit_check.py` | PR 범위의 커밋(병합 커밋 제외) 메시지나 feature 브랜치 이름에 SWR·CR·INC ID 없음 |
| 비밀값 | gitleaks `detect` | 탐지 1건 이상 |
| 정적 보안 분석 | Semgrep(`p/default`, `p/typescript`, `p/dockerfile`, `p/github-actions` 규칙 묶음) | 탐지 1건 이상 |
| 의존성 취약점 | `npm audit --audit-level=high`, Trivy fs | High 이상 1건 이상 |
| 이미지 취약점 | Trivy image(실행 이미지) | High 이상 중 수정 버전이 있는 것 1건 이상(`--ignore-unfixed`) |
| 요구사항 추적 | `doorstop --error-all`, `tools/trace_check.py`, `tools/req_tables.py --check` | SWR-018, 019 조건. release PR에서는 SWR-023 조건 추가 |

- 커버리지는 공통 규약 4절 기준보다 엄격하게, 모든 등급에 문장·분기 100%를 적용한다. 코드가 작아 차이가 없기 때문이다.
- 기준을 바꾸려면 CR과 이 문서의 개정이 필요하다(DEC-0013: 검사를 끄거나 기준을 낮추지 않는다).
