# ADR-0004 개발 환경: Docker 개발 컨테이너 하나를 로컬 개발과 CI에 함께 쓴다

- 상태: 승인
- 날짜: 2026-11-28 / 결정자: 민수님
- 추적: SWR-016, SWR-018, SWR-051, SWR-059 / dev-foundation DEC-0004(개발 환경 검증), Q9(Dev Container 도입)

## 맥락

민수님 지시(2026-11-28): "lightsail 사양에 맞게 docker 구성하고 그 안에 개발 환경도 모두 셋팅해서 검증해줘."

- CI 필수 검사(SWR-016)는 도구가 많다. 린트, 타입, 테스트, 커버리지, 중복, 비밀값, 정적 보안 분석, 취약점, 추적 검사다.
- 로컬과 CI의 도구 버전이 다르면 "로컬에서는 통과, CI에서는 실패"가 생긴다.
- Lightsail 서버는 x86_64, vCPU 2, 메모리 2GB다(2026-11-28 SSH로 조회).

## 대안

| 대안 | 장점 | 단점 |
|---|---|---|
| A. 개발 컨테이너 이미지 하나를 로컬과 CI가 같이 씀 | 도구 버전이 한곳에서 고정된다. 새 PC에서도 같은 환경이 바로 생긴다 | 이미지가 크다(브라우저 포함). 처음 빌드가 오래 걸린다 |
| B. WSL에 도구를 직접 설치, CI는 Actions 기본 러너 | 시작이 빠르다 | 환경이 두 벌이 되어 버전이 어긋난다 |

## 결정

A를 택한다. 민수님 지시에 따른 결정이다.

## 결과

- `.devcontainer/Dockerfile`:
  - Playwright 공식 이미지(Node.js와 Chromium·Firefox·WebKit 포함)를 바탕으로 한다.
  - 다음 도구를 버전 고정으로 넣는다: Doorstop, Semgrep, gitleaks, Trivy, jscpd.
  - 제품 JS 도구(TypeScript, Vite, Vitest, ESLint, Prettier)는 package.json에 고정한다.
- 플랫폼은 linux/amd64로 서버와 같게 한다.
- 컨테이너 자원 제한은 서버와 같은 CPU 2, 메모리 2GB다(`devcontainer.json`의 runArgs). 이 제한에서도 검사가 도는지 확인한다.
- `verify-env`로 도구가 모두 실행되는지 확인한다.
- 실행 이미지는 따로 둔다(`docker/Dockerfile`). 서버에는 개발 도구를 올리지 않는다.
- WebKit은 Safari 엔진이지만 iOS Safari 실기기와 같지 않다. 그래서 Safari 판정은 실기기로 한다(SWR-040, ST-057).
