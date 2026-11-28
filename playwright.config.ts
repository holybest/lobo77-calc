// 시스템 테스트(v8)와 HTTP 통합 테스트(IT-004) 설정. 대상 주소는 BASE_URL(기본: 로컬 실행 이미지).
// 화면 크기는 SWR-040의 기준 크기. Edge는 Chromium 엔진으로, iPhone·iPad Safari는 WebKit 엔진으로 대신 시험한다.
// 폰·태블릿은 모바일 모드(isMobile, 터치)로 흉내 낸다. 실기기 Safari·Edge는 수동 시험 기록으로 보완한다(ST-057).
// PICT(조합 시험)는 쓰지 않았다: 입력 매개변수가 카드 하나와 상태 둘뿐이라 조합 폭발이 없다.
// 추적: SWR-040, ST-039, ST-057
import { defineConfig } from '@playwright/test';

const baseURL = process.env['BASE_URL'] ?? 'http://127.0.0.1:8080';
const screens = [
  { name: 'android-phone-portrait', browserName: 'chromium', width: 360, height: 640, touch: true },
  { name: 'android-tablet-portrait', browserName: 'chromium', width: 800, height: 1280, touch: true },
  { name: 'android-tablet-landscape', browserName: 'chromium', width: 1280, height: 800, touch: true },
  { name: 'iphone-portrait', browserName: 'webkit', width: 375, height: 667, touch: true },
  { name: 'ipad-portrait', browserName: 'webkit', width: 768, height: 1024, touch: true },
  { name: 'ipad-landscape', browserName: 'webkit', width: 1024, height: 768, touch: true },
  { name: 'pc-chrome', browserName: 'chromium', width: 1280, height: 720, touch: false },
  { name: 'pc-edge-as-chromium', browserName: 'chromium', width: 1280, height: 720, touch: false },
] as const;

export default defineConfig({
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL },
  projects: [
    { name: 'http', testDir: 'tests/integration', testMatch: /http\.spec\.ts/ },
    ...screens.map((screen) => ({
      name: screen.name,
      testDir: 'tests/system',
      use: {
        browserName: screen.browserName,
        viewport: { width: screen.width, height: screen.height },
        hasTouch: screen.touch,
        isMobile: screen.touch,
      },
    })),
  ],
});
