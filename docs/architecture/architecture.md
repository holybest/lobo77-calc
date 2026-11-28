# 아키텍처 기술서 — Lobo77 계산기 웹 (PoC)

> V모델 v3 산출물이다. 승인된 소프트웨어 요구사항(SWR)을 어떤 부품(컴포넌트)으로 나누고, 부품끼리 어떤 약속(인터페이스)으로 연결하며, 어디에 배치할지 정한다. v7 통합 테스트의 합격 기준이 된다.

- 버전: 1.0 / 상태: **기준선**(아래 승인 기록)
- 상위 문서: [소프트웨어 요구사항 명세서](../requirements/software.md) 1.0
- 위험 등급: B. 테일러링은 다음과 같다.
  - 뷰: 3.1~3.3과 보안 뷰를 둔다.
  - 그 밖에 인터페이스, ADR, 통합 테스트 설계를 둔다.
  - STRIDE는 외부 경계만 점검한다.

## 0. 용어

| 표기 | 뜻 |
|---|---|
| CMP-xxx | 컴포넌트. 한 가지 책임을 가진 부품 |
| IF-NNN | 인터페이스. 컴포넌트가 밖에 공개하는 연산과 약속. IF-001~005는 SW 요구사항 명세서의 외부 인터페이스, IF-101~는 내부 인터페이스 |
| ADR-NNNN | 아키텍처 결정 기록. 되돌리기 어려운 결정과 대안, 이유 |
| QAS-N | 품질 속성 시나리오. 품질 요구를 "자극 → 응답 → 측정값"으로 쓴 것 |
| IT-NNN | 통합 테스트. 인터페이스로 연결한 부품이 약속대로 동작하는지 시험 |
| STRIDE | 위협 분류 6가지: 위장, 변조, 부인, 정보 노출, 서비스 거부, 권한 상승 |

## 1. 이해관계자와 관심사

| 이해관계자 | 관심사 | 다루는 뷰 |
|---|---|---|
| 플레이어 | 빠르고 정확한 계산, 끊김 중 동작, 화면 배치 | 컴포넌트, 동적 |
| 민수님(운영자·승인자) | 승인 1회 배포, 수작업 없음, 서버 안전 | 배치, 보안 |
| 개발자(AI 포함) | 시험하기 쉬운 구조, 같은 도구 환경 | 컴포넌트, 개발 환경(ADR-0004) |

## 2. 아키텍처 동인

### 2.1 품질 속성 시나리오

| ID | 출처 / 자극 | 환경 | 응답 | 측정 | 추적 |
|---|---|---|---|---|---|
| QAS-1 | 플레이어 / 카드 버튼 누름 | 측정 기기, 평상시 | 누적값·종료 표시 갱신 | 100ms 이하(100%) | SWR-030 |
| QAS-2 | 네트워크 / 연결 끊김 | 화면을 연 뒤 | 계산·저장 계속 | 기능 저하 0 | SWR-013 |
| QAS-3 | 서버 / 프로세스 종료·재부팅 | 운영 중 | 자동 재시작 | 5분 안에 첫 화면 응답 | SWR-033 |
| QAS-4 | 공격자 / 공개 HTTP 임의 요청 | 인터넷 | 정적 파일·버전 외 거부 | 404/405, 쓰기 경로 0 | SWR-034, 052 |
| QAS-5 | 민수님 / release 태그 + 승인 | 배포 | 자동 교체·확인·로그 | 수작업 0, 승인 전 변경 0 | SWR-020~022 |

### 2.2 제약

- 웹 애플리케이션이어야 한다(SWR-050).
- Docker 이미지로 빌드하고 Lightsail에서 실행한다(SWR-051). Lightsail 사양은 x86_64, vCPU 2, 메모리 2GB다.
- 공개 포트는 22와 80뿐이다(SWR-052).
- 배포 정보는 저장소 밖에 둔다(SWR-054).
- 서버에 게임 상태를 저장하지 않는다(SWR-055).
- 브랜치는 Gitflow를 따른다(SWR-058).
- 요구사항은 Doorstop으로 관리한다(SWR-059).

## 3. 뷰

### 3.1 컨텍스트 (C4-1)

```
          ┌───────────────┐      HTTP 80       ┌──────────────────────────┐
플레이어 ─▶│ 브라우저       │──────────────────▶│ Lightsail: CMP-web(nginx) │
          │ (계산기 앱)    │◀── 정적 파일·버전 ──│                          │
          └──────┬────────┘                    └───────────▲──────────────┘
                 │ localStorage                              │ SSH 22(명령 고정 키)
                 ▼                                           │
          [브라우저 저장소]               ┌──────────────────┴─────────────┐
                                          │ GitHub: 저장소, Actions CI,      │
민수님 ── PR·태그·승인 ──────────────────▶│ 브랜치 보호, production 환경     │
                                          └─────────────────────────────────┘
```

### 3.2 컨테이너·배치 (C4-2)

| 실행 단위 | 위치 | 기술 | 자원 |
|---|---|---|---|
| 계산기 앱(정적 JS) | 플레이어 브라우저 | TypeScript → Vite 빌드 결과(ADR-0001) | 브라우저 |
| CMP-web | Lightsail 서버의 Docker 컨테이너 | Alpine 3.24 + nginx(nginx 사용자), 8080 → 호스트 80(ADR-0002) | 메모리 128MB, CPU 0.5, 읽기 전용, 재시작 unless-stopped |
| CMP-deploy | Lightsail 서버 호스트 | 배포 스크립트 `/usr/local/bin/lobo77-deploy`(ADR-0003) | — |
| CMP-pipeline | GitHub Actions 러너 | 워크플로 + 개발 컨테이너 이미지(ADR-0004, 0006) | 러너 |

### 3.3 컴포넌트 (C4-3)

브라우저 앱 안의 컴포넌트와 의존 방향은 다음과 같다. 화살표는 "사용한다"를 뜻한다.

```
          main.ts(조립)
              │
              ▼
        CMP-app(흐름 제어)
        │       │        │
   IF-101   IF-102   IF-103
        ▼       ▼        ▼
  CMP-game  CMP-store  CMP-ui
 (업무 규칙) (저장소)   (화면)
               │          │
          IF-003(외부)  DOM(외부)
```

- 순환이 없다. CMP-game은 아무것도 사용하지 않는다. 가장 안정적인 업무 규칙이다.
- CMP-store와 CMP-ui는 외부 기술(localStorage, DOM)을 감싼다. CMP-app은 이 둘을 인터페이스로만 쓴다(의존 역전).

### 3.4 동적 (핵심 시나리오)

**S1·S2 카드 입력:**

```
플레이어 → ui: 카드 버튼 클릭
ui → app: onCard(card)
app → game: applyCard(state, card)
game → app: 새 상태(종료 판정 포함)
app → store: save(새 상태)
store → app: SaveResult        [실패면 app → store: clear()  (SWR-026)]
app → ui: render(새 상태)
```

**S3 화면 열기:**

```
app → store: load()
  found  → app → game: isConsistent(state) ─ 참: 그 상태 / 거짓: newGame + store.clear()
  empty, unavailable → newGame()
  invalid → newGame() + store.clear()
app → ui: render
```

### 3.5 데이터

| 데이터 | 소유 컴포넌트 | 일관성 |
|---|---|---|
| 게임 상태(누적값, 상태) | CMP-app이 메모리에 둔다. 저장은 CMP-store만 한다 | 바뀔 때마다 저장. 저장 형식은 `{"v":1,"total":정수,"status":"playing"\|"over"}` |
| 카드·종료값 | CMP-game(코드 상수) | 바뀌지 않음 |
| 실행 버전 | CMP-web(`/version.json`, 이미지 빌드 때 생성) | 이미지마다 고정 |

### 3.6 보안 (신뢰 경계)

```
[인터넷] ══B1══▶ [Lightsail: nginx 컨테이너]     B1: 공개 HTTP 80
[GitHub Actions] ══B2══▶ [Lightsail: 배포 스크립트]  B2: SSH 22, 명령 고정 키
[GitHub 저장소(공개)] ══B3══▶ [Actions 러너]       B3: 공개 PR 코드가 CI에서 실행됨
```

## 4. 컴포넌트 목록

| CMP | 책임(한 문장) | 할당된 SWR | 제공 IF | 사용 IF | 소유 데이터 |
|---|---|---|---|---|---|
| CMP-game | 카드 적용, 종료 판정, 새 게임, 상태 유효성 같은 게임 규칙을 계산한다 | 001, 002, 006, 007, 008, 012(규칙 부분), 024(입력당 1회 적용), 031 | IF-101 | 없음 | 카드·종료값 상수 |
| CMP-store | 게임 상태를 브라우저 저장소에 저장·읽기·삭제한다 | 009, 010, 011, 012(형식 부분), 026, 043, 055 | IF-102 | IF-003(localStorage) | 저장 키 하나 |
| CMP-ui | 화면을 그리고 버튼 입력을 알린다 | 003, 004, 024(클릭 1회=이벤트 1회), 030, 032, 040, 042 | IF-103 | DOM | 화면 요소 |
| CMP-app | 화면 열기와 입력 흐름을 조율한다 | 005, 010, 011, 012, 013, 026 | (진입점 `startApp`) | IF-101, 102, 103 | 현재 게임 상태(메모리) |
| CMP-web | 정적 파일과 버전을 HTTP로 제공한다 | 014, 015, 033, 034, 041, 051 | IF-002 | 없음 | 빌드 결과물 |
| CMP-deploy | 승인된 태그 이미지를 서버에서 교체하고 확인한다 | 020(형식 검사), 021, 022, 033, 056, 057 | IF-005 | Docker | 실행 중 컨테이너 |
| CMP-pipeline | PR 검사, 추적 검사, 릴리스 빌드·배포 요청을 실행한다 | 016~023, 025, 053, 054, 058, 059, 060 | IF-004 | IF-005, GitHub API | 워크플로, 검사 스크립트 |

- 모든 SWR이 컴포넌트에 할당됐다. 제약 050, 052는 배치(3.2)와 ADR-0001, 0002에 할당했다. 전체 대응은 [SW 요구사항 명세서 6장 추적 매트릭스](../requirements/software.md)의 v3 열에 있다.
- SWR 근거가 없는 컴포넌트는 없다.

## 5. 인터페이스 계약

### IF-101 GameRules (제공: CMP-game, 사용: CMP-app)

TypeScript 모듈 `src/game/rules.ts`의 공개 함수다. 순수 함수로, 부수 효과가 없다.

| 연산 | 입력 | 출력 | 사전·사후 조건 |
|---|---|---|---|
| `newGame()` | 없음 | `GameState {total:0, status:'playing'}` | — |
| `applyCard(state, card)` | `GameState`, `Card`(17종 중 하나) | 새 `GameState` | 종료 상태면 입력과 같은 값. 진행 상태면 total에 카드 값을 더하고 종료 판정. 입력 객체는 바꾸지 않는다 |
| `isConsistent(state)` | `GameState` | `boolean` | total이 종료값이면 status는 'over'여야 하고, 아니면 'playing'이어야 참 |
| `CARDS` | — | 17종 카드 목록(화면 순서) | 바뀌지 않음 |

- 오류 모델: 타입으로 잘못된 카드 입력을 막는다. 실행 중 오류는 없다.

### IF-102 GameStore (제공: CMP-store, 사용: CMP-app)

| 연산 | 출력 | 오류 모델 |
|---|---|---|
| `load()` | `LoadResult`: `{kind:'found', state}`, `{kind:'empty'}`, `{kind:'invalid'}`, `{kind:'unavailable'}` | 저장소 예외는 `unavailable`, 형식 오류는 `invalid`로 바꾼다. 예외를 밖으로 던지지 않는다 |
| `save(state)` | `StoreResult {ok:boolean}` | 쓰기 예외는 `ok:false` |
| `clear()` | `StoreResult {ok:boolean}` | 삭제 예외는 `ok:false` |

- `found`는 형식만 검사한 값이다. 규칙 일관성은 CMP-app이 IF-101로 확인한다.
- 생성: `createGameStore(storage: StorageLike)`. `StorageLike`는 getItem·setItem·removeItem만 가진 작은 인터페이스다. 그래서 시험할 때 가짜 저장소로 바꿀 수 있다.

### IF-103 GameView (제공: CMP-ui, 사용: CMP-app)

| 연산 | 입력 | 출력 |
|---|---|---|
| `render(state)` | `GameState` | `boolean`(그리기 성공) |
| `onCard(handler)` | `(card) => void` | `boolean`(등록 성공) |
| `onNew(handler)` | `() => void` | `boolean` |

- 생성: `createGameView(root: HTMLElement, cards)`. 클릭 한 번에 handler를 한 번만 부른다. click 이벤트만 쓰고 touch 이벤트는 따로 받지 않는다(SWR-024).

### IF-002 HTTP (제공: CMP-web, 사용: 브라우저, CMP-deploy, CMP-pipeline)

| 요청 | 응답 |
|---|---|
| `GET/HEAD /` | 200, 계산기 화면 |
| `GET/HEAD /assets/*`(빌드 결과물) | 200 |
| `GET/HEAD /version.json` | 200, `{"version":"vX.Y.Z"}`, 캐시 금지 |
| 없는 경로(모든 메서드) | 404 |
| 있는 경로에 GET·HEAD 외 메서드 | 405 |

### IF-005 Deploy (제공: CMP-deploy, 사용: CMP-pipeline)

- 전송: SSH 22. 사용자는 `lobo77deploy`이고, 키의 authorized_keys 옵션은 `command="/usr/local/bin/lobo77-deploy",restrict`다.
- 입력: SSH 명령 문자열 `vX.Y.Z sha256:<64자리>`(태그와 CI가 게시한 이미지 digest). 형식이 다르면 종료 코드 2로 끝내고 아무것도 바꾸지 않는다. 이미지는 digest로 받는다.
- 출력: 표준 출력에 단계별 한 줄씩 낸다(`STEP pull|replace|check-root|check-version|rollback|cleanup OK|FAIL ...`). 종료 코드는 0 성공, 2 입력 오류, 3 이미지 받기 실패, 4 교체·확인 실패다.
- 확인 실패 때는 이전 컨테이너로 되돌린 뒤 작업을 실패로 끝낸다(SWR-022, v0.1.1).

### IF-004 GitHub ↔ CI (제공: CMP-pipeline)

- PR 이벤트(develop, main 대상): 필수 검사 작업 `checks`와 `runtime-image`를 실행한다.
- 태그 push(`v*.*.*`): 워크플로 `release`를 실행한다. 순서는 다음과 같다.
  1. main에 있는 커밋인지 확인한다.
  2. 검사를 실행한다.
  3. 이미지를 GHCR에 올린다.
  4. production 환경 승인을 기다린다.
  5. IF-005를 호출한다.

## 5-1. 의존 규칙 (기계 검사)

ESLint `no-restricted-imports`로 강제한다(`eslint.config.js`).

| 규칙 | 이유 |
|---|---|
| `src/game/**`는 다른 `src/**`를 import할 수 없다 | 업무 규칙의 독립 |
| `src/store/**`는 `src/ui/**`, `src/app/**`를 import할 수 없다 | 저장소는 화면·흐름을 모른다 |
| `src/ui/**`는 `src/store/**`, `src/app/**`를 import할 수 없다 | 화면은 저장소·흐름을 모른다 |
| `src/app/**`는 각 컴포넌트의 공개 파일(`index.ts`)만 import한다 | 인터페이스로만 연결 |

## 5-2. 설계 원칙 점검

| CMP | 응집도 | 결합도 | 캡슐화 | SOLID |
|---|---|---|---|---|
| game | 높음: 규칙 계산만 | 의존 0 | 상수와 내부 판정 함수는 공개 목록 밖 | S: 규칙이 바뀔 때만 바뀐다. D: 외부 기술 없음 |
| store | 높음: 저장만 | `StorageLike` 하나 | 키·형식 숨김 | D: 실제 localStorage 대신 가짜를 주입 |
| ui | 높음: 그리기·입력만 | DOM, 콜백 | 요소 숨김 | I: 연산 3개 |
| app | 흐름 조율만 | IF 3개 | 현재 상태는 클로저 안 | D: 구현이 아닌 IF에 의존 |

## 6. 위협 모델 (STRIDE, 외부 경계)

| 경계 | 위협 | 대응 |
|---|---|---|
| B1 공개 HTTP | 서비스 거부(대량 요청) | 컨테이너 자원 상한(메모리 128MB, CPU 0.5)으로 서버의 다른 기능(SSH)을 보호한다. 가용률 요구가 없어 그 밖의 대응은 하지 않는다(위험 수용) |
| B1 | 정보 노출 | 정적 파일만 제공. 디렉터리 목록·서버 버전 노출 끔. 서버에 사용자 데이터 없음(SWR-055) |
| B1 | 변조·권한 상승 | 컨테이너는 비루트, 읽기 전용 파일 시스템, 모든 권한(capability) 제거, no-new-privileges |
| B2 배포 SSH | 위장(키 탈취) | 키는 GitHub production 환경 비밀값에만 둔다. 승인이 있어야 그 작업이 실행된다 |
| B2 | 권한 상승(셸 획득) | `command=` + `restrict`로 셸, 포트 전달, 파일 전송을 막는다. 스크립트는 입력을 정규식으로 검사한다 |
| B2 | 부인 | 배포 스크립트 출력과 Actions 로그, 승인자 기록이 남는다 |
| B2 | 변조(태그 바꿔치기) | 서버는 태그가 아니라 CI가 검사·게시한 digest로 이미지를 받는다(v0.1.1) |
| B3 공개 PR | 변조(외부 PR이 비밀값을 탈취) | 비밀값은 production 환경에만 있고 PR 워크플로는 쓰지 않는다. 외부 포크 PR은 비밀값을 받지 못한다(GitHub 기본) |
| B3 | 공급망(취약 의존성) | 버전 고정, Trivy와 npm audit 검사, 다운로드 체크섬 검증 |

- 남은 위험: SSH 22가 인터넷에 공개돼 있다(SWR-052, 민수님 결정). 비밀번호 로그인은 서버 기본 설정상 꺼져 있다고 가정한다. v8 인스펙션에서 확인한다.
- 이번 위협 모델에서 새 파생 SWR은 없다. 대응은 모두 기존 SWR(034, 052, 054, 056)과 설계 요소로 처리했다.

## 7. 평가 (ATAM 경량)

| 구분 | 내용 |
|---|---|
| 민감점 | 계산을 브라우저 안에서 하는 결정(ADR-0001)이 QAS-1과 QAS-2를 모두 좌우한다 |
| 절충점 | 개발 컨테이너에 브라우저 3종을 넣어 시험 범위를 넓혔다. 대신 이미지가 4.1GB로 커서 CI 시간이 늘어난다(ADR-0004) |
| 위험 R1 | iOS Safari 실기기에서 HTTP 페이지의 저장 동작을 확인하지 못했다. WebKit 엔진 시험은 통과했다(TBD-04 스파이크). v8 실기기 시험에서 확인한다 |
| 위험 R2 | Lightsail 방화벽의 HTTP 80은 AWS 콘솔에서만 열 수 있다. Claude는 AWS 접근 수단이 없어 민수님이 해야 한다 |
| 위험 R3 | GHCR 패키지의 공개 여부: 첫 게시 때 비공개가 되면 서버가 이미지를 받지 못한다. 첫 릴리스 때 확인한다 |

## 8. 통합 테스트 설계

- 전략: 점진적 상향식이다.
  1. game + store + ui를 app으로 묶는다(jsdom).
  2. 빌드한 결과물을 실행 이미지(CMP-web)에 넣고 HTTP로 시험한다.
  3. 배포 스크립트를 로컬 Docker로 시험한다.

| IT | 인터페이스 | 내용 | 테스트 더블 |
|---|---|---|---|
| IT-001 | IF-101·103 via app | 카드 클릭 → 누적값 표시, 종료 → 입력 무시, NEW | 실제 game·ui, 가짜 저장소 |
| IT-002 | IF-102 via app | 저장 후 다시 시작하면 복원된다. 깨진 값과 불일치 값은 새 게임으로 시작한다 | 가짜 저장소(메모리) |
| IT-003 | IF-102 오류 | 쓰기 실패 → clear 호출. 읽기 실패 → 새 게임, 오류 표시 없음 | 예외를 던지는 가짜 저장소 |
| IT-004 | IF-002 | `/` 200, `/version.json` 200·형식, 없는 경로 404(GET·POST), `/`에 POST·PUT·DELETE 405 | 실제 실행 이미지 |
| IT-005 | IF-005 | 정상 태그 → 단계 4개 OK, 잘못된 태그 → 종료 2·변경 없음, 없는 이미지 → 종료 3, 시작 못 하는 이미지 → 종료 4 | 로컬 Docker(서버 대신) |
| IT-006 | IF-004 | PR에서 필수 검사가 실행되고, 실패하면 병합이 막힌다 | 실제 GitHub(시스템 테스트 ST-026~028과 함께) |

## 9. 뷰 간 대응과 일관성

- 컴포넌트 이름(CMP-game, store, ui, app, web, deploy, pipeline)은 3.2, 3.3, 4, 5, 8장에서 같다.
- IF-001(사용자 화면)은 IF-103으로, IF-003(브라우저 저장소)은 IF-102 뒤의 `StorageLike`로 구현한다.

## 10. 결정 목록

| ADR | 결정 | 상태 |
|---|---|---|
| [ADR-0001](adr/ADR-0001-frontend-typescript-vite.md) | TypeScript + Vite, 프레임워크 없음 | 승인 |
| [ADR-0002](adr/ADR-0002-web-server-nginx.md) | 정적 제공: nginx 비루트 컨테이너 | 승인(일괄 승인) |
| [ADR-0003](adr/ADR-0003-deploy-forced-command-ssh.md) | 배포: 명령 고정 SSH 키 | 승인 |
| [ADR-0004](adr/ADR-0004-dev-container.md) | 개발 컨테이너를 로컬과 CI가 같이 씀 | 승인 |
| [ADR-0005](adr/ADR-0005-state-localstorage.md) | 상태 저장: localStorage | 승인(일괄 승인) |
| [ADR-0006](adr/ADR-0006-ci-and-quality-gates.md) | CI 구성과 품질 기준(TBD-06) | 승인(일괄 승인) |

## 승인 기록

- 2026-11-28, 민수님 일괄 승인: "이후 단계는 내가 모두 승인한 걸로 하고 계획한 모든 단계 진행하고 이슈 확인해줘."
  - 이 발언에 따라 이 문서와 ADR-0002, 0005, 0006을 승인으로 기록한다.
  - 일괄 승인이므로 개별 검토가 없었다. 리뷰 지적과 남은 위험은 단계 보고에 모아 민수님께 보고한다.
