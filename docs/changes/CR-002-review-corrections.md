# CR-002 v3~v9 리뷰 지적에 따른 요구사항 보정 (배포 뒤 변경 요청)

- 상태: 승인(2026-11-28, 민수님 "나머지 진행해" — 배포 뒤 변경 요청 1건 진행 지시)
- 날짜: 2026-11-28 / 제기: Claude(산출물 리뷰 R-03, R-06, R-27)
- 대상 기준선: SW 요구사항 명세서 1.1 → 1.2. 배포된 릴리스 v0.1.1 이후 첫 변경 요청(AT-013)

## 변경

| 항목 | 변경 | 근거 |
|---|---|---|
| SWR-003 문장 | "키보드로는 포커스된 버튼을 Enter·Space로 누르는 브라우저 기본 동작만 허용하고(버튼 한 번 누름과 같게 처리), 숫자 키 같은 그 밖의 키 입력을 누적값에 반영하지 않아야 한다"를 추가 | R-27: "키보드 입력 없음"이 실제 동작(포커스된 버튼의 Enter)과 달랐다 |
| SWR-015, 051, 057 속성 | `verify_stage: post-release` 추가 | R-03: 배포가 있어야 확인할 수 있는데 표시가 빠졌다 |
| 추적 검사 도구 | 결과 칸이 정확히 `통과`일 때만 통과로 센다. `통과(부분)` 등은 통과가 아니다 | R-06: 부분 결과가 release 게이트를 통과했다 |

## 영향 분석 (도구 출력, 2026-11-28)

`doorstop`, `tools/trace_check.py` 출력:

```
WARNING: SWR: SWR-003: unreviewed changes
WARNING: SWR: SWR-015: unreviewed changes
WARNING: SWR: SWR-051: unreviewed changes
WARNING: SWR: SWR-057: unreviewed changes
ERROR   영향 SWR-003: 테스트 tests/system/app.spec.ts:79, tests/unit/game.test.ts:182, tests/unit/view.test.ts:28, tests/unit/view.test.ts:100
ERROR   영향 SWR-015: 테스트 tests/integration/http.spec.ts:14
ERROR   영향 SWR-051: 테스트 없음
ERROR   영향 SWR-057: 테스트 없음
```

- 속성(`verify_stage`)만 바뀐 항목도 감지됐다. CR-001에서 지문 범위를 넓힌 효과다.
- 영향 테스트 처리:
  - ST-005-006: Enter·Space 동작을 시험하도록 바꿨다(8개 환경 통과).
  - UT-game-010, UT-ui-001, UT-ui-004: 바뀐 문장과 모순이 없어 그대로 둔다. 숫자 키 무시는 그대로다.
  - IT-004a(SWR-015): 시험 내용은 같고, 검증 시점만 배포 뒤로 바뀐다.
- 엄격 판정의 결과: SWR-017(ST-028 부분 확인)이 release 게이트에서 실패한다. 민수님의 관리자 병합 시도(PR #9)로 확인해야 한다.
- 코드 변경: 없음. 화면 동작은 이미 이 문장대로였다.

## 재배포

v0.1.2로 다시 릴리스한다(release 브랜치 → main → 태그 → 승인 → 배포). 결과는 인수 테스트 보고서 4절 AT-013에 적는다.

## 승인 기록

- 2026-11-28, 민수님: "나머지 진행해"(배포 뒤 변경 요청 1건 진행을 포함한 남은 일 진행 지시). 변경 범위는 Claude가 리뷰 지적에서 골랐다. 민수님이 사후에 확인해야 한다.
