# 통합 테스트 보고서 (v7) — Lobo77 계산기 웹

- 전략: 점진적 상향식(아키텍처 8장)
- 환경: 개발 컨테이너. HTTP 통합은 실행 이미지를 서버와 같은 제한(메모리 128MB, CPU 0.5, 읽기 전용, 권한 제거)으로 띄워 시험했다.

## 결과 (인터페이스 커버리지)

| IF | 연산·오류 응답 | 테스트 | 결과 |
|---|---|---|---|
| IF-101 GameRules | newGame, applyCard, isConsistent, CARDS | IT-001(실제 game + ui), 단위 테스트 | 통과 |
| IF-102 GameStore | load(found/empty/invalid/unavailable), save(ok/실패), clear(ok/실패) | IT-002, IT-003 | 통과 |
| IF-103 GameView | render, onCard, onNew | IT-001 | 통과 |
| IF-002 HTTP | GET·HEAD /, /version.json, 없는 경로 404(GET·POST), 405(POST·PUT·DELETE), 보안 헤더, 캐시 금지 | IT-004a, IT-004b | 통과 |
| IF-005 Deploy | 정상(4단계 OK), 입력 오류(2), 이미지 받기 실패(3), 교체·확인 실패(4) | IT-005a~d(가짜 docker·curl), 실제 서버 키 제한 시험(서버 준비 기록) | 통과 |
| IF-004 GitHub ↔ CI | PR 필수 검사 실행, 실패·진행 중 병합 차단 | PR #2, #3의 CI, ST-028 | 부분 통과(아래) |

- 인터페이스 커버리지: IF-101, 102, 103, 002, 005의 모든 연산과 계약상 오류 응답을 실행했다(100%).
- IF-004는 다음까지 확인했다.
  - PR 검사 실행
  - 진행 중 PR의 병합 차단(`mergeStateStatus: BLOCKED`)
  - 브랜치 보호 설정(관리자 포함, 필수 검사 2개)
- "검사가 실패한 PR을 관리자 권한으로 병합 시도 → 거부"는 실행하지 못했다. Claude 실행 권한 분류기가 관리자 병합 시도를 막았다.

## 진행 중 발견한 결함

| 내용 | 처리 |
|---|---|
| 실행 이미지에서 `version.json`을 비루트 단계에서 쓰려 해 빌드 실패 | 빌드 단계에서 생성 |
| nginx 공식 이미지의 CRITICAL 취약점(수정 버전 있음) | Alpine nginx로 교체(ADR-0002 변경 기록) |
| Semgrep `p/default`가 찾은 결함: location 안 `add_header` 때문에 `/version.json`에 보안 헤더가 빠짐 | server 수준 헤더 + `expires`로 수정, IT-004a에 헤더 확인 추가 |
| 시험 기대값 오류(IT-003: 42+2=44는 종료값) | 시험 수정 |

## 승인 기록

- 2026-11-28, 민수님 일괄 승인: "이후 단계는 내가 모두 승인한 걸로 하고 계획한 모든 단계 진행하고 이슈 확인해줘."

## v0.1.1 추가 (2026-11-28)

| 시험 | 내용 | 결과 |
|---|---|---|
| IT-005a~f | digest 입력, 잘못된 입력 6종, 받기 실패, 교체·확인 실패, 되돌리기, 성공 뒤 정리(가짜 docker·curl) | 6 통과 |
| IF-005 실제 Docker | 로컬 레지스트리(registry:2.8.3)에 v9.0.1·v9.0.2 이미지를 올리고 digest로 실행: ① v9.0.1 정상 배포(4단계 OK) ② v9.0.2 이미지를 v9.0.3이라 주장 → check-version FAIL, rollback OK, 서비스가 v9.0.1로 남음 ③ v9.0.2 정상 배포, cleanup OK | 통과 |
