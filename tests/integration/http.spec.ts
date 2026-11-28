import { expect, test } from '@playwright/test';

/**
 * @test IT-004a 첫 화면과 버전 조회
 * @brief 목적: 실행 이미지(CMP-web)가 IF-002 약속대로 첫 화면과 버전을 제공하는지 확인한다
 * @par 입력
 *   GET /, GET /version.json, HEAD /
 * @par 절차
 *   1. 실행 이미지를 띄운 주소(BASE_URL)로 요청한다
 * @par 예상 출력
 *   / 200·계산기 루트 요소 포함, /version.json 200·{"version":"vX.Y.Z"}·캐시 금지, 두 응답 모두 보안 헤더(nosniff, no-referrer), HEAD / 200
 * @see SWR-014, SWR-015, IF-002
 */
test('IT-004a 첫 화면과 버전을 제공한다', async ({ request }) => {
  const root = await request.get('/');
  expect(root.status()).toBe(200);
  expect(await root.text()).toContain('id="app"');
  const version = await request.get('/version.json');
  expect(version.status()).toBe(200);
  expect(version.headers()['cache-control']).toBe('no-cache');
  expect((await version.json()).version).toMatch(/^v\d+\.\d+\.\d+$/);
  for (const response of [root, version]) {
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['referrer-policy']).toBe('no-referrer');
  }
  expect((await request.head('/')).status()).toBe(200);
});

/**
 * @test IT-004b 없는 경로와 허용하지 않는 메서드
 * @brief 목적: 없는 경로는 메서드와 관계없이 404, 있는 경로에 GET·HEAD 외 메서드는 405인지 확인한다
 * @par 입력
 *   GET·POST /nope, POST·PUT·DELETE /
 * @par 절차
 *   1. 각 요청을 보낸다
 * @par 예상 출력
 *   /nope 404(GET, POST), / 405(POST, PUT, DELETE), 응답 헤더에 서버 버전 없음
 * @see SWR-034, IF-002
 */
test('IT-004b 없는 경로 404, 허용하지 않는 메서드 405', async ({ request }) => {
  expect((await request.get('/nope')).status()).toBe(404);
  expect((await request.post('/nope')).status()).toBe(404);
  for (const method of ['post', 'put', 'delete'] as const) {
    const response = await request[method]('/');
    expect(response.status()).toBe(405);
  }
  const server = (await request.get('/')).headers()['server'] ?? '';
  expect(server).not.toMatch(/\d/);
});
