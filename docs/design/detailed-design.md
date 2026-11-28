# 상세 설계서 — Lobo77 계산기 웹 (PoC)

> V모델 v4 산출물이다. 아키텍처의 컴포넌트를 파일·함수 수준으로 나누고, 단위 테스트(UT) 케이스를 설계한다. v6 단위 테스트의 합격 기준이 된다.

- 버전: 1.0 / 상태: **기준선**(아래 승인 기록)
- 상위 문서: [아키텍처 기술서](../architecture/architecture.md) 1.0
- 반환 규칙(v5 필수): 모든 함수는 값을 반환하고, return은 함수 마지막에 한 번만 쓴다. 실패는 상태 값(결과 객체)으로 돌려준다.

## 1. 모듈과 파일

| 설계 단위(DD) | 파일 | 책임(한 문장) | 공개 인터페이스 |
|---|---|---|---|
| DD-game.rules | `src/game/rules.ts` | 카드 적용·종료 판정·일관성 검사를 계산한다 | `CARDS`, `newGame`, `applyCard`, `isConsistent`, 타입 `Card`, `GameState`, `GameStatus` |
| DD-game.index | `src/game/index.ts` | 게임 컴포넌트의 공개 목록 | 위 재공개 |
| DD-store.gameStore | `src/store/game-store.ts` | 상태를 직렬화해 저장소에 저장·읽기·삭제한다 | `createGameStore`, 타입 `GameStore`, `StorageLike`, `LoadResult`, `StoreResult` |
| DD-store.codec | `src/store/codec.ts` | 저장 문자열과 상태를 서로 바꾸고 형식을 검사한다(내부) | `encodeState`, `decodeState` |
| DD-ui.view | `src/ui/view.ts` | 버튼과 표시를 만들고 그리며 클릭을 알린다 | `createGameView`, 타입 `GameView` |
| DD-ui.style | `src/ui/style.css` | 스크롤 없는 배치 | — |
| DD-app.controller | `src/app/controller.ts` | 시작 상태 결정과 입력 흐름을 조율한다 | `startApp`, 타입 `AppDeps` |
| DD-main | `src/main.ts` | 실제 localStorage와 DOM으로 조립한다(커버리지 제외) | — |

## 2. 설계 관점

### 2.1 정보 (타입)

```ts
type Card = -10 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 22 | 33 | 44 | 55 | 66 | 76;
type GameStatus = 'playing' | 'over';
interface GameState { readonly total: number; readonly status: GameStatus }
type LoadResult = { kind: 'found'; state: GameState } | { kind: 'empty' } | { kind: 'invalid' } | { kind: 'unavailable' };
interface StoreResult { readonly ok: boolean }
```

### 2.2 상태 (게임)

```
[playing] ──applyCard(card): 새 total이 종료값──▶ [over]
[playing] ──applyCard(card): 그 밖──▶ [playing]
[over]    ──applyCard(card)──▶ [over] (변화 없음)
[any]     ──newGame──▶ [playing, total 0]
```

종료값: total ∈ {11, 22, 33, 44, 55, 66} 또는 total ≥ 77

### 2.3 알고리즘

- `applyCard(state, card)`: next = state. state.status가 'playing'이면 total' = total + card, next = {total', status: 종료값(total') ? 'over' : 'playing'}. 마지막에 next를 반환한다.
- `isConsistent(state)`: `Number.isInteger(total)`이고, status === (종료값(total) ? 'over' : 'playing')이면 참.
- `decodeState(text)`: JSON 해석에 실패하거나, v가 1이 아니거나, total이 정수가 아니거나, status가 둘 중 하나가 아니면 `invalid`로 판정한다.
- `startApp`: 시작 상태는 3.4 동적 뷰를 따른다. 카드 입력 처리 순서는 다음과 같다.
  1. next = applyCard
  2. next가 현재와 다르면 save한다. save가 실패하면 clear를 시도한다(SWR-026).
  3. render한다.

### 2.4 화면 배치 (SWR-032, 040, 042)

- 세로 화면에서는 위 30%에 누적값과 종료 표시를 둔다. 아래 70%는 버튼 격자 5열×4행이다(카드 17 + 빈칸 2 + NEW).
- 가로 화면(`orientation: landscape`)에서는 왼쪽 35%에 표시, 오른쪽 65%에 격자를 둔다.
- 크기는 `100dvh`, `100dvw`와 `clamp()`로 정한다. 그래서 360×640에서도 스크롤이 없다. 누적값 글자는 `-999` 4자리를 기준으로 맞춘다.
- 종료 표시는 텍스트 "GAME OVER"와 배경색 변경이다(효과음·플래시는 범위 밖).

## 3. 오류 처리와 로깅

- localStorage 예외(`SecurityError`, `QuotaExceededError` 등)는 `game-store.ts`에서만 잡는다. 잡은 예외는 결과 값으로 바꾼다. 오류 메시지는 화면에 띄우지 않는다(SWR-011).
- 콘솔 로그는 남기지 않는다. 사용자 데이터가 없고, 진단은 시험으로 한다.

## 4. 단위 테스트 설계 (ISO/IEC/IEEE 29119-4)

| UT | 대상 | 기법 | 입력 → 예상 | 추적 |
|---|---|---|---|---|
| UT-game-001 | newGame | — | → {0, playing} | SWR-005 |
| UT-game-002 | applyCard 양수 카드 16종 | 동등 분할(카드 클래스) | 시작값(종료 안 걸리게) + 카드 → 합, playing | SWR-001 |
| UT-game-003 | applyCard -10 | 경계값 | 30 → 20, 0 → -10(playing) | SWR-002 |
| UT-game-004 | 종료값 6개 | 동등 분할 | 6+5, 20+2, 30+3, 40+4, 50+5, 60+6 → over | SWR-006 |
| UT-game-005 | 77 경계 | 경계값 | 70+6=76 playing, 70+7=77 over, 70+76=146 over | SWR-006 |
| UT-game-006 | 빼기로 종료 | 경계값 | 21-10=11 over, 12-10=2 playing | SWR-006 |
| UT-game-007 | 종료 중 입력 | 상태 전이 | over(11) + 2, -10 → 그대로, 같은 객체 값 | SWR-007 |
| UT-game-008 | 입력 불변 | — | applyCard 후 원래 state 값이 바뀌지 않음 | SWR-024 |
| UT-game-009 | isConsistent | 결정표 | (11, over)참, (11, playing)거짓, (10, playing)참, (10, over)거짓, (77, over)참, (1.5, playing)거짓 | SWR-012 |
| UT-game-010 | CARDS | — | 17개, 값 목록과 순서 | SWR-003 |
| UT-store-001 | load 빈 저장소 | — | empty | SWR-005 |
| UT-store-002 | save 후 load | — | found, 같은 상태 | SWR-009, 010 |
| UT-store-003 | load 형식 오류 | 동등 분할 | JSON 아님, v≠1, total 소수·문자열, status 미상 → invalid | SWR-012 |
| UT-store-004 | getItem 예외 | 오류 추측 | unavailable | SWR-011 |
| UT-store-005 | setItem 예외 | 오류 추측 | ok:false | SWR-011, 026 |
| UT-store-006 | clear 정상·예외 | — | ok:true, ok:false | SWR-026, 043 |
| UT-ui-001 | 버튼 구성 | — | 카드 17개(값·순서), NEW 1개, 그 밖의 입력 요소 0 | SWR-003 |
| UT-ui-002 | render 표시 | 동등 분할 | 25 → "25", -10 → "-10", 0 → "0", over → 종료 표시 보임 | SWR-004, 006 |
| UT-ui-003 | 클릭 1회 = 호출 1회 | — | 카드 클릭 → onCard(card) 1회, NEW 클릭 → onNew 1회 | SWR-024 |
| UT-ui-004 | 숫자 키 무시 | — | keydown "5" → 핸들러 호출 0 | SWR-003 |
| UT-app-001 | 시작: empty·unavailable | 결정표 | 0, playing으로 render | SWR-005, 011 |
| UT-app-002 | 시작: found 일관 | — | 그 상태로 render | SWR-010 |
| UT-app-003 | 시작: found 불일치, invalid | 결정표 | 0, playing + clear 호출 | SWR-012 |
| UT-app-004 | 카드 → 저장·그리기 | — | save(next), render(next) | SWR-009 |
| UT-app-005 | 저장 실패 → clear 시도 | 오류 추측 | clear 1회 호출, render는 정상 | SWR-026 |
| UT-app-006 | 종료 중 카드 → 저장 안 함 | 상태 전이 | save 0회, render(같은 상태) | SWR-007 |
| UT-app-007 | NEW → 0 저장·그리기 | — | save({0,playing}) | SWR-008 |
| UT-app-008 | NEW 저장 실패 → clear 시도 | 오류 추측 | clear 1회, render({0, playing}) | SWR-026 |
| UT-ui-005 | 핸들러 등록 전 클릭 | 오류 추측 | 예외 없음(기본 핸들러는 아무것도 하지 않고 false) | SWR-024 |

- 커버리지 목표: `src/**`(main.ts 제외)의 문장·분기·함수·줄 100%(품질 기준).
- 테스트 이름에 UT ID를 넣고, 주석은 공통 규약 9절 형식(JSDoc 블록: `@test`, `@brief`, `@par 입력`, `@par 절차`, `@par 예상 출력`, `@see`)을 따른다.

## 5. 설계 원칙 점검

| 모듈 | 단일 책임 | 인터페이스 경유 | 반환 규칙 |
|---|---|---|---|
| rules | 규칙 계산만 | 다른 모듈 import 없음 | 순수 함수, 마지막 단일 반환 |
| game-store, codec | 저장소 입출력, 형식 변환 | codec은 store 내부에서만 사용 | 결과 객체 반환 |
| view | 화면만 | 콜백으로 app에 알림 | 등록·그리기 성공을 boolean으로 반환 |
| controller | 흐름만 | IF-101·102·103만 사용 | `startApp`은 `boolean`(시작 성공) 반환 |

## 6. 구현 계획

| 작업 | 내용 | 추적 |
|---|---|---|
| T1 | 프로젝트 뼈대(package.json, tsconfig, Vite, ESLint, Prettier, Vitest), CI 워크플로, 검사 스크립트 | SWR-016~019, 023, 025, 060 |
| T2 | game: UT-game 먼저 작성(실패 확인) → 구현 | SWR-001~008, 012, 024 |
| T3 | store: UT-store → 구현 | SWR-009~012, 026, 043 |
| T4 | ui: UT-ui → 구현, 스타일 | SWR-003, 004, 024, 032, 040, 042 |
| T5 | app: UT-app → 구현, main 조립 | SWR-005, 010~013, 026 |
| T6 | 통합 테스트 IT-001~005, 배포 스크립트 | IF-101~103, IF-002, IF-005 |
| T7 | 시스템 테스트(Playwright, 8개 화면 크기, Chromium·WebKit) | SWR-001~013, 024, 026, 030~032, 040~043, 055 |

## 승인 기록

- 2026-11-28, 민수님 일괄 승인: "이후 단계는 내가 모두 승인한 걸로 하고 계획한 모든 단계 진행하고 이슈 확인해줘."
- 2026-11-28, 민수님: "이건 전체 개발 체계를 확인하기 위한 절차니까, 자동 승인으로 마지막까지 진행해줘." — 이번 PoC는 체계 검증 절차이므로 앞선 일괄 승인을 사후 확정하고, 이후 게이트도 자동 승인으로 한다. 리뷰 R-01·R-02의 "사람의 개별 확인 없음"은 이 결정으로 수용한 위험이다.

## 7. 컴포넌트 밖 실행 단위 상세 (리뷰 R-11 보완, 2026-11-28)

| DD | 파일 | 책임 | 공개 계약 | 시험 |
|---|---|---|---|---|
| DD-web.nginx | `docker/nginx.conf`, `docker/nginx-main.conf`, `docker/Dockerfile` | 정적 파일과 버전 제공, 비루트·읽기 전용 실행 | IF-002 | IT-004a·b, ST-042·043 |
| DD-deploy.script | `scripts/server/lobo77-deploy` | 입력 검사 → digest로 받기 → 이전 보관·교체 → 확인 → 되돌리기·정리 | IF-005(종료 코드 0/2/3/4, STEP 줄) | IT-005a~f, ST-036, ST-034·034b |
| DD-pipeline.ci | `.github/workflows/ci.yml` | PR 필수 검사 실행 | IF-004 | ST-026~028b |
| DD-pipeline.release | `.github/workflows/release.yml` | 태그 검증 → 재검사·게시 → 승인 → 배포·인터넷 확인 | IF-004, IF-005 호출 | ST-033·034·034b |
| DD-tools.trace | `tools/trace_check.py`, `tools/testlib.py` | 추적·기록·산출물 게이트 판정 | 종료 코드 0/1, 모드(기본/release/post-release) | UT-tools-002·003, ST-030·053·060·061 |
| DD-tools.tables | `tools/req_tables.py` | Doorstop 항목에서 명세서 표 생성 | `--check` 종료 코드 | UT-tools-001 |
| DD-tools.commit | `tools/commit_check.py` | 커밋·브랜치 추적 ID 검사 | 종료 코드 0/1 | UT-tools-004, ST-055 |
| DD-tools.testdoc | `tools/test_doc_check.py` | 테스트 주석 6항목 검사 | 종료 코드 0/1 | 결함 주입(ST-027) |

- 반환 규칙(v5): Bash 배포 스크립트와 Python 도구는 TypeScript 반환 규칙 검사(ESLint) 대상이 아니다. 대신 종료 코드로 결과를 돌려준다.
- 남은 것(수용): 배포 스크립트의 시험용 환경 변수(LOBO77_*)를 운영 스크립트에 둔다(리뷰 R-29). 명령 고정 키로는 환경 변수를 바꿀 수 없어 운영에 영향이 없다.
