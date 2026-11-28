# ADR-0005 게임 상태 저장: localStorage

- 상태: 승인(2026-11-28 민수님 일괄 승인)
- 날짜: 2026-11-28 / 결정자: 민수님(일괄 승인), 권장: Claude
- 추적: SWR-009~012, 026, 043, 055 / QAS-2

## 대안

| 대안 | 평가 |
|---|---|
| A. localStorage | 동기 API라 단순하다. 정수 두 개 저장에 충분하다. 시험 결과 HTTP 페이지에서도 WebKit·Chromium·Firefox 모두 동작했다(스파이크, 아래) |
| B. IndexedDB | 비동기라 흐름이 복잡해진다. 이 데이터량에는 과하다 |
| C. 쿠키 | 매 요청마다 서버로 전송된다. SWR-055(서버로 보내지 않음)에 어긋난다 |

## 결정

A를 택한다. 저장 키는 `lobo77-calc/game` 하나, 형식은 `{"v":1,"total":정수,"status":"playing"|"over"}`다.

## 스파이크(TBD-04, 2026-11-28)

- 방법:
  - nginx 컨테이너를 컨테이너 네트워크 이름으로 열었다(HTTP, localhost가 아닌 출처라 보안 연결 아님).
  - Playwright 1.49.1로 WebKit, Chromium, Firefox에서 저장과 새로고침 뒤 읽기를 했다.
- 결과: 세 엔진 모두 `ok:1 → ok:2`(새로고침 뒤 유지), `isSecureContext=false`.
- 남은 것: iPhone·iPad Safari 실기기는 확인하지 못했다. v8 실기기 시험(ST-057)에서 확인한다. 실패해도 SWR-011에 따라 계산은 정상으로 동작한다.
