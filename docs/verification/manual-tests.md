# 수동 시험 기록

자동화하지 않는 시스템 테스트의 결과를 적는다(SWR-018). 결과 열은 마지막 칸이고, `통과`로 시작해야 통과로 센다.

| ST | 요구사항 | 환경 | 일시 | 실행자 | 결과 |
|---|---|---|---|---|---|
| ST-027 | SWR-016 | 로컬 개발 컨테이너(CI와 같은 이미지·명령), 저장소 사본 | 2026-11-28 | Claude | 통과: 결함 16종 주입. 빌드(가져다 쓰는 파일의 문법 오류), 형식, 린트, 타입, 복잡도, 중복, 테스트, 커버리지, 테스트 주석, 반환 규칙, 의존 규칙, 비밀값(커밋한 AWS 키 형식), 추적(없는 ID, 상위 없는 SWR), 커밋 ID가 모두 실패로 잡힘. 정적 보안 분석은 `p/typescript`만으로는 `eval`을 못 잡아 `p/default`를 추가한 뒤 잡힘. `innerHTML` 대입은 어떤 규칙 묶음으로도 잡히지 않음(남은 위험) |
| ST-030 | SWR-018 | 같음 | 2026-11-28 | Claude | 통과: 없는 요구사항 ID 마커, 상위 링크 없는 SWR 주입 → 실패. 주석 없는 테스트 → 테스트 주석 검사와 추적 검사 모두 실패 |
| ST-029 | SWR-025 | GitHub develop 보호 브랜치 | 2026-11-28 | Claude | 통과: 직접 push → `GH006 Protected branch update failed`(관리자 계정, enforce_admins 켬). main도 같은 보호 설정 |
| ST-055 | SWR-060 | 로컬 개발 컨테이너, 결함 주입 | 2026-11-28 | Claude | 통과: 추적 ID 없는 커밋 → commit_check 종료 코드 1(ST-027 결함 주입 중 commit-id) |
| ST-061 | SWR-019 | feature/CR-001 브랜치 | 2026-11-28 | Claude | 통과: SWR-018 문장 변경 → `doorstop`이 `unreviewed changes` 보고, trace_check가 영향 목록과 함께 오류(종료 코드 1). `doorstop review` 뒤 통과([CR-001](../changes/CR-001-post-release-verification.md)) |
