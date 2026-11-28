# 수동 시험 기록

자동화하지 않는 시스템 테스트의 결과를 적는다(SWR-018). 결과 열은 마지막 칸이고, `통과`로 시작해야 통과로 센다.

| ST | 요구사항 | 환경 | 일시 | 실행자 | 결과 |
|---|---|---|---|---|---|
| ST-027 | SWR-016 | 로컬 개발 컨테이너(CI와 같은 이미지·명령), 저장소 사본 | 2026-11-28 | Claude | 통과: 결함 16종 주입. 빌드(가져다 쓰는 파일의 문법 오류), 형식, 린트, 타입, 복잡도, 중복, 테스트, 커버리지, 테스트 주석, 반환 규칙, 의존 규칙, 비밀값(커밋한 AWS 키 형식), 추적(없는 ID, 상위 없는 SWR), 커밋 ID가 모두 실패로 잡힘. 정적 보안 분석은 `p/typescript`만으로는 `eval`을 못 잡아 `p/default`를 추가한 뒤 잡힘. `innerHTML` 대입은 어떤 규칙 묶음으로도 잡히지 않음(남은 위험) |
| ST-030 | SWR-018 | 같음 | 2026-11-28 | Claude | 통과: 없는 요구사항 ID 마커, 상위 링크 없는 SWR 주입 → 실패. 주석 없는 테스트 → 테스트 주석 검사와 추적 검사 모두 실패 |
| ST-029 | SWR-025 | GitHub develop 보호 브랜치 | 2026-11-28 | Claude | 통과: 직접 push → `GH006 Protected branch update failed`(관리자 계정, enforce_admins 켬). main도 같은 보호 설정 |
| ST-055 | SWR-060 | 로컬 개발 컨테이너, 결함 주입 | 2026-11-28 | Claude | 통과: 추적 ID 없는 커밋 → commit_check 종료 코드 1(ST-027 결함 주입 중 commit-id) |
| ST-061 | SWR-019 | feature/CR-001 브랜치 | 2026-11-28 | Claude | 통과: SWR-018 문장 변경 → `doorstop`이 `unreviewed changes` 보고, trace_check가 영향 목록과 함께 오류(종료 코드 1). `doorstop review` 뒤 통과([CR-001](../changes/CR-001-post-release-verification.md)) |
| ST-028 | SWR-017 | GitHub PR #3, 브랜치 보호 | 2026-11-28 | Claude | 통과(부분): 검사 진행 중 PR #3 → `mergeStateStatus: BLOCKED`, 통과 뒤 `CLEAN`. 보호 설정은 enforce_admins true, 필수 검사 checks·runtime-image, strict. 실패 PR의 관리자 병합 시도는 Claude 권한 분류기가 막아 실행하지 못함(민수님 확인 필요) |
| ST-053 | SWR-023 | 로컬 개발 컨테이너, 저장소 사본 | 2026-11-28 | Claude | 통과: 산출물 하나 삭제 → `산출물 없음` 오류, 승인 기록 비움 → `승인 기록 없음` 오류(종료 코드 1). 정상 상태 → 산출물 오류 0. 이 시험에서 번호 붙은 제목(`## 8. 승인 기록`)을 못 찾던 도구 결함을 발견해 고침 |
| ST-024 | SWR-014 | 인터넷(이 PC → 서버 공인 IP), v0.1.1 | 2026-11-28 | Claude | 통과: `GET /` 200, `/version.json` = {"version":"v0.1.1"}. 릴리스 deploy 작업의 인터넷 확인도 통과 |
| ST-033 | SWR-020 | GitHub release 실행 46147142910 | 2026-11-28 | Claude | 통과: 빌드 뒤 deploy 작업이 production 승인 대기(waiting). 승인 전 서버 컨테이너 0개(v0.1.0 실행은 승인 없이 취소, 서버 무변경). 승인 1회(holybest, production) 뒤 배포 |
| ST-034 | SWR-021 | 같음 | 2026-11-28 | Claude | 통과: 로그에 digest(sha256:4d59c7319014…)와 STEP pull·replace·check-root·check-version OK. 서버 컨테이너 이미지가 같은 digest. 게시 전 HTTP·시스템 테스트 재실행 통과 |
| ST-040 | SWR-033 | Lightsail 서버 | 2026-11-28 | Claude | 통과: 컨테이너 주 프로세스 kill -9 → 1초 만에 첫 화면 응답(재시작 횟수 1). Docker 서비스 자동 시작 enabled |
| ST-048 | SWR-052 | 인터넷 → 서버 공인 IP | 2026-11-28 | Claude | 통과: 22·80 열림, 443·8080·2375 닫힘 |
| ST-049 | SWR-054 | release 실행 로그 2,494줄 | 2026-11-28 | Claude | 통과: 서버 IP 0건, 개인키 0건(비밀값은 *** 마스킹 10곳). 저장소 비밀값 스캔(gitleaks) 통과 |
| ST-057 | SWR-040, SWR-014 | iPhone Safari(민수님), 인터넷 → 서버 v0.1.1(http://<서버IP>/). PC 브라우저로 로컬 미리보기도 확인 | 2026-11-28 | 민수님 | 통과(iPhone Safari 화면 표시·동작): "iPhone Safari에서 뜨는 것 확인했고, … 정상 동작하는 것 확인했어." iPad Safari·안드로이드·PC Edge, 새로고침 유지의 개별 확인은 기록 없음 |
| ST-041 | SWR-033 | Lightsail 서버 재부팅(민수님 "나머지 진행해") | 2026-11-28 | Claude | 통과: 운영체제 부팅 22:15:07 → 컨테이너 시작 22:15:17(10초, 기준 5분). 재부팅 명령부터 인터넷 응답까지 25초, 버전 v0.1.1 유지 |
| ST-028b | SWR-017 | GitHub PR #9(일부러 린트 위반, 필수 검사 checks 실패) | 2026-11-28 | 민수님 | 통과: 소유자(관리자) 계정으로 열었을 때 "Required checks failing", "Merge pull request" 버튼 비활성, 우회 선택지 없음(화면 확인). PR #9는 병합하지 않고 닫음 |
| ST-025 | SWR-015 | 운영 서버(인터넷) | 2026-11-28 | Claude | 통과: v0.1.1 배포 뒤 `/version.json` = v0.1.1, v0.1.2 배포 뒤 = v0.1.2(배포 태그와 일치) |
| ST-036 | SWR-022 | 로컬 실제 Docker + 로컬 레지스트리(registry:2.8.3), digest로 실행 | 2026-11-28 | Claude | 통과: 버전이 맞지 않는 이미지 배포 → check-version FAIL, rollback OK, 서비스가 이전 버전으로 남음(통합 테스트 보고서 v0.1.1 절) |
| ST-042 | SWR-034 | 운영 서버(인터넷), v0.1.2 | 2026-11-28 | Claude | 통과: 없는 경로 GET·POST → 404 |
| ST-043 | SWR-034 | 같음 | 2026-11-28 | Claude | 통과: `/`에 POST·PUT·DELETE → 405. 응답 헤더 Server에 버전 없음, nosniff·no-referrer 있음 |
| ST-035 | SWR-021 | 운영 서버 sshd 기록(journalctl -u ssh) | 2026-11-28 | Claude | 통과: v0.1.2 배포 시각(22:51:04) 로그인 성공은 `lobo77deploy`(CI 키 지문 SHA256:4V+Wbx…)뿐. 사람 계정 `ubuntu` 로그인은 배포 뒤(22:55:44) |
| ST-034b | SWR-021 | GitHub release 실행 46150962081(v0.1.2) | 2026-11-28 | Claude | 통과: 승인 1회(holybest) 뒤 digest(sha256:4c6bec354411…)로 배포, STEP pull·replace·check-root·check-version·cleanup OK(이전 v0.1.1 컨테이너 보관 뒤 정리), 인터넷에서 v0.1.2 확인 |
| ST-057b | SWR-040, SWR-014 | PC Windows Chrome·Edge, 안드로이드 폰 Chrome → 운영 서버 v0.1.2 | 2026-11-28 | 민수님 | 통과: "windows에서 chome, edge는 실행 확인했어", "안드로이드 폰 chome에서 접속/동작 확인했어." |

