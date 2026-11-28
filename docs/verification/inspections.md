# 인스펙션 기록

검증 방법에 인스펙션(I)이 있는 요구사항의 확인 결과를 적는다(SWR-018). 결과 열은 마지막 칸이고, `통과`로 시작해야 통과로 센다.

| 요구사항 | 확인 내용 | 일시 | 확인자 | 결과 |
|---|---|---|---|---|
| SWR-003 | 코드 리뷰: 입력 처리 경로는 `src/ui/view.ts`의 click 리스너 2개(카드 격자, NEW)뿐이다. 키보드·입력 요소 없음 | 2026-11-28 | Claude | 통과 |
| SWR-050 | 아키텍처 리뷰: 브라우저에서 동작하는 정적 웹 앱(ADR-0001), Vite 빌드 결과물만 제공 | 2026-11-28 | Claude | 통과 |
| SWR-051 | 아키텍처·CI 리뷰: CI가 `docker/Dockerfile`로 linux/amd64 이미지를 빌드한다. 2026-11-28 v0.1.1이 Lightsail 서버의 Docker에서 digest로 실행 중임을 확인(`docker inspect`) | 2026-11-28 | Claude | 통과 |
| SWR-053 | `gh api repos/holybest/lobo77-calc --jq .visibility` → public. 요구사항(`docs/requirements`, `reqs/`)과 소스가 같은 저장소에 있음 | 2026-11-28 | Claude | 통과 |
| SWR-055 | 코드 리뷰: `src/`에 fetch, XMLHttpRequest, WebSocket, sendBeacon, document.cookie 사용 없음(grep). 상태는 `src/store`의 localStorage에만 씀 | 2026-11-28 | Claude | 통과 |
| SWR-056 | 위협 모델(아키텍처 6장)의 배포 권한 범위: 명령 고정(`command=`, `restrict`) 키로 배포 스크립트만 실행. 셸·명령 끼워 넣기·포트 전달 거부를 시험으로 확인([서버 준비 기록](../operations/server-setup.md)). 남은 위험(통과 판정과 별개): 배포 계정이 docker 그룹이라 스크립트 결함 시 권한이 크다 | 2026-11-28 | Claude | 통과 |
| SWR-057 | [최초 서버 준비 기록](../operations/server-setup.md)이 있고, 수작업은 C-11 범위(실행 환경 설치, 배포 자격 등록, 배포 스크립트 설치·갱신)와 민수님의 Lightsail 방화벽 HTTP 80 개방뿐이다. 그 밖의 서버 변경(컨테이너 교체)은 release 파이프라인으로 했다 | 2026-11-28 | Claude | 통과 |
| SWR-058 | 원격 브랜치와 병합 경로: feature/* → develop(PR #1~#3, #8), release/v0.1.0 → main(PR #4)·develop(PR #5), hotfix/v0.1.1 → main(PR #6)·develop(PR #7), 태그 v0.1.0·v0.1.1 | 2026-11-28 | Claude | 통과 |
| SWR-059 | `reqs/`에 Doorstop 문서 STK·C·L·SWR이 있고, 모든 자동 테스트 주석 `@see`가 SWR ID를 가리킨다(trace_check 오류 0) | 2026-11-28 | Claude | 통과 |
| SWR-052 | Lightsail 방화벽: 민수님이 HTTP(TCP 80, 모든 IPv4) 규칙을 추가한 화면 확인(2026-11-28). SSH 22는 기존 규칙 유지. 외부 포트 확인과 일치 | 2026-11-28 | 민수님(화면), Claude | 통과 |
| SWR-054 | release.yml은 배포 정보를 production 환경 비밀값(DEPLOY_HOST, DEPLOY_KNOWN_HOSTS, DEPLOY_SSH_KEY)으로만 읽는다. 키 파일은 trap으로 삭제 | 2026-11-28 | Claude | 통과 |
