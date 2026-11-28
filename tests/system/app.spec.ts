import { expect, test, type Page } from '@playwright/test';

const KEY = 'lobo77-calc/game';

async function open(page: Page, saved?: string): Promise<boolean> {
  await page.addInitScript(
    ([key, value]) => {
      if (value !== undefined && !sessionStorage.getItem('seeded')) {
        localStorage.setItem(key as string, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [KEY, saved],
  );
  await page.goto('/');
  return true;
}

const total = (page: Page) => page.getByTestId('total');
const over = (page: Page) => page.getByTestId('over');
const card = (page: Page, value: number) => page.locator(`button[data-card="${value}"]`);
const press = async (page: Page, values: (number | 'NEW')[]): Promise<boolean> => {
  for (const value of values) {
    await (value === 'NEW' ? page.locator('button[data-new]') : card(page, value)).click();
  }
  return true;
};

/**
 * @test ST-001-024 게임 기능 묶음
 * @brief 목적: 각 기준 환경에서 카드 더하기·빼기, 음수, 종료값·77 경계, 종료 중 입력 무시, NEW가 요구사항대로인지 확인한다(ST-057 환경별 기능 묶음)
 * @par 입력
 *   시작 0에서 5 → 6 → 2 → NEW → -10 → NEW → 22 → NEW → 10을 7번(70) → 6 → 7
 * @par 절차
 *   1. 저장소를 비운 상태로 연다
 *   2. 순서대로 누르며 누적값과 종료 표시를 확인한다
 * @par 예상 출력
 *   0, 5, 11 종료, 11 유지, -10, 22 종료, 70, 76 진행, 83 종료
 * @see SWR-001, SWR-002, SWR-004, SWR-005, SWR-006, SWR-007, SWR-008, SWR-040
 */
test('ST-001-024 게임 기능 묶음', async ({ page }) => {
  await open(page);
  await expect(total(page)).toHaveText('0');
  await expect(over(page)).toBeHidden();
  await press(page, [5]);
  await expect(total(page)).toHaveText('5');
  await press(page, [6]);
  await expect(total(page)).toHaveText('11');
  await expect(over(page)).toBeVisible();
  await press(page, [2]);
  await expect(total(page)).toHaveText('11');
  await press(page, ['NEW', -10]);
  await expect(total(page)).toHaveText('-10');
  await press(page, ['NEW', 22]);
  await expect(over(page)).toBeVisible();
  await press(page, ['NEW', 10, 10, 10, 10, 10, 10, 10]);
  await expect(total(page)).toHaveText('70');
  await expect(over(page)).toBeHidden();
  await press(page, [6]);
  await expect(total(page)).toHaveText('76');
  await expect(over(page)).toBeHidden();
  await press(page, [7]);
  await expect(total(page)).toHaveText('83');
  await expect(over(page)).toBeVisible();
});

/**
 * @test ST-005-006 입력 수단
 * @brief 목적: 입력 요소가 카드 17개와 NEW뿐이고, 숫자 키는 무시되며, 포커스된 버튼의 Enter·Space는 한 번 누름으로 처리되는지 확인한다(CR-002)
 * @par 입력
 *   화면의 button·input 요소, 키보드 "5", 카드 5 버튼에 포커스 후 Enter, 이어서 Space
 * @par 절차
 *   1. 요소를 센다
 *   2. 숫자 키를 누른다
 *   3. 카드 5에 포커스를 두고 Enter, Space를 한 번씩 누른다
 * @par 예상 출력
 *   button 18개, input·select·textarea 0개, 숫자 키 뒤 0 유지, Enter 뒤 5, Space 뒤 10
 * @see SWR-003, SWR-024
 */
test('ST-005-006 입력은 버튼 18개와 버튼의 Enter·Space뿐', async ({ page }) => {
  await open(page);
  await expect(page.locator('button')).toHaveCount(18);
  await expect(page.locator('input, select, textarea')).toHaveCount(0);
  await page.keyboard.press('5');
  await expect(total(page)).toHaveText('0');
  await card(page, 5).focus();
  await page.keyboard.press('Enter');
  await expect(total(page)).toHaveText('5');
  await page.keyboard.press('Space');
  await expect(total(page)).toHaveText('10');
});

/**
 * @test ST-018-020 새로고침 복원
 * @brief 목적: 진행 중·종료 상태가 새로고침 뒤에도 유지되고, NEW 뒤 새로고침하면 0인지 확인한다
 * @par 입력
 *   10, 10, 22(=42 진행) → 새로고침, 5, 6(종료 상태 만들기) 뒤 새로고침, NEW 뒤 새로고침
 * @par 절차
 *   1. 버튼을 누르고 페이지를 다시 읽는다
 * @par 예상 출력
 *   42 진행, 22 종료 유지, 0
 * @see SWR-009, SWR-010
 */
test('ST-018-020 새로고침해도 게임이 유지된다', async ({ page }) => {
  await open(page);
  await press(page, [10, 10, 22]);
  await expect(total(page)).toHaveText('42');
  await page.reload();
  await expect(total(page)).toHaveText('42');
  await press(page, ['NEW', 22]);
  await page.reload();
  await expect(total(page)).toHaveText('22');
  await expect(over(page)).toBeVisible();
  await press(page, ['NEW']);
  await page.reload();
  await expect(total(page)).toHaveText('0');
});

/**
 * @test ST-021 저장소 차단
 * @brief 목적: 브라우저 저장소가 예외를 던져도 계산이 정상이고 새로고침하면 0인지 확인한다(차단을 초기화 스크립트로 흉내냄)
 * @par 입력
 *   모든 localStorage 연산이 예외를 던지게 한 페이지, 5, 6, NEW, 2, 새로고침
 * @par 절차
 *   1. 연산마다 예외를 던지게 하고 연다
 *   2. 버튼을 누르고 새로고침한다
 * @par 예상 출력
 *   11 종료 → 0 → 2 → 새로고침 뒤 0, 페이지 오류 0건
 * @see SWR-011
 */
test('ST-021 저장소가 막혀도 계산은 정상', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const deny = (): never => {
      throw new DOMException('denied', 'SecurityError');
    };
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: deny, setItem: deny, removeItem: deny },
    });
  });
  await page.goto('/');
  await press(page, [5, 6]);
  await expect(over(page)).toBeVisible();
  await press(page, ['NEW', 2]);
  await expect(total(page)).toHaveText('2');
  await page.reload();
  await expect(total(page)).toHaveText('0');
  expect(errors).toEqual([]);
});

/**
 * @test ST-022 무효 저장값
 * @brief 목적: 깨진 값이나 규칙과 맞지 않는 값이 저장돼 있으면 0으로 시작하는지 확인한다
 * @par 입력
 *   저장값 {"v":1,"total":11,"status":"playing"}(규칙과 맞지 않는 값. 형식이 깨진 값은 IT-002·UT-store-003에서 시험)
 * @par 절차
 *   1. 저장값을 넣고 연다
 * @par 예상 출력
 *   0 진행
 * @see SWR-012
 */
test('ST-022 무효 저장값은 버린다', async ({ page }) => {
  await open(page, '{"v":1,"total":11,"status":"playing"}');
  await expect(total(page)).toHaveText('0');
  await expect(over(page)).toBeHidden();
});

/**
 * @test ST-023 네트워크 끊김
 * @brief 목적: 연 뒤 네트워크가 끊겨도 입력·종료·NEW와 저장이 동작하는지 확인한다
 * @par 입력
 *   6을 만든 뒤 오프라인, 5, NEW
 * @par 절차
 *   1. 연 뒤 오프라인으로 바꾼다
 *   2. 버튼을 누르고 저장값을 읽는다
 * @par 예상 출력
 *   11 종료, 저장값 total 11·over, NEW 뒤 0
 * @see SWR-013
 */
test('ST-023 오프라인에서도 동작한다', async ({ page, context }) => {
  await open(page);
  await press(page, [6]);
  await context.setOffline(true);
  await press(page, [5]);
  await expect(over(page)).toBeVisible();
  const saved = await page.evaluate((key) => localStorage.getItem(key), KEY);
  expect(saved).toBe('{"v":1,"total":11,"status":"over"}');
  await press(page, ['NEW']);
  await expect(total(page)).toHaveText('0');
  await context.setOffline(false);
});

/**
 * @test ST-039 스크롤 없는 배치
 * @brief 목적: 기준 화면 크기에서 스크롤 없이 모든 버튼·누적값·종료 표시가 화면 안에 있고 겹치지 않는지 확인한다
 * @par 입력
 *   현재 프로젝트의 기준 화면 크기, 종료 상태(11)
 * @par 절차
 *   1. 종료 상태로 연다
 *   2. 문서 높이·너비와 각 요소의 사각형을 잰다
 * @par 예상 출력
 *   문서 크기 ≤ 화면 크기, 모든 요소가 화면 안, 버튼끼리 겹침 0
 * @see SWR-032, SWR-040
 */
test('ST-039 스크롤 없이 모두 보인다', async ({ page }) => {
  await open(page, '{"v":1,"total":11,"status":"over"}');
  const layout = await page.evaluate(() => {
    const inView = (r: DOMRect): boolean =>
      r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
    const rects = [...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    const extra = ['[data-testid="total"]', '[data-testid="over"]'].map((s) =>
      (document.querySelector(s) as HTMLElement).getBoundingClientRect(),
    );
    let overlaps = 0;
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach((b) => {
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) overlaps += 1;
      }),
    );
    const doc = document.scrollingElement as HTMLElement;
    return {
      scroll: doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth,
      outside: [...rects, ...extra].filter((r) => !inView(r)).length,
      overlaps,
    };
  });
  expect(layout).toEqual({ scroll: false, outside: 0, overlaps: 0 });
});

/**
 * @test ST-046 표시 범위
 * @brief 목적: 누적값 -999와 152가 잘리지 않고 표시되는지 확인한다
 * @par 입력
 *   저장값 -999 진행, 152 종료
 * @par 절차
 *   1. 저장값으로 연다
 *   2. 누적값 요소의 내용 너비와 보이는 너비를 비교한다
 * @par 예상 출력
 *   scrollWidth ≤ clientWidth, 요소가 화면 안
 * @see SWR-042
 */
test('ST-046 -999와 152가 잘리지 않는다', async ({ page }) => {
  await page.goto('/');
  for (const saved of ['{"v":1,"total":-999,"status":"playing"}', '{"v":1,"total":152,"status":"over"}']) {
    await page.evaluate(([key, value]) => localStorage.setItem(key as string, value as string), [KEY, saved]);
    await page.reload();
    await expect(total(page)).toHaveText(JSON.parse(saved).total.toString());
    const fits = await total(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.scrollWidth <= el.clientWidth && r.right <= innerWidth && r.left >= 0;
    });
    expect(fits).toBe(true);
  }
});

/**
 * @test ST-038-058 연타
 * @brief 목적: 200ms 간격 연타는 빠짐없이, 50ms 간격 연타는 중복 없이 반영되는지 확인한다
 * @par 입력
 *   시작 -100에서 카드 2를 200ms 간격 30회, 다시 -100에서 50ms 간격 20회
 * @par 절차
 *   1. 저장값 -100으로 연다
 *   2. 간격을 두고 클릭한다
 * @par 예상 출력
 *   200ms: -40 정확히, 50ms: -60 이하
 * @see SWR-031, SWR-024
 */
test('ST-038-058 연타가 정확하다', async ({ page }) => {
  await open(page, '{"v":1,"total":-100,"status":"playing"}');
  for (let i = 0; i < 30; i += 1) {
    await card(page, 2).click();
    await page.waitForTimeout(200);
  }
  await expect(total(page)).toHaveText('-40');
  await page.evaluate((key) => localStorage.setItem(key, '{"v":1,"total":-100,"status":"playing"}'), KEY);
  await page.reload();
  for (let i = 0; i < 20; i += 1) {
    await card(page, 2).click({ delay: 0 });
    await page.waitForTimeout(50);
  }
  expect(Number(await total(page).textContent())).toBeLessThanOrEqual(-60);
});

/**
 * @test ST-037 응답 시간(앱 처리)
 * @brief 목적: 카드 클릭부터 앱이 누적값·종료 표시를 바꾸기까지의 처리 시간이 100ms 이하인지 잰다. 화면 그리기까지의 체감 시간은 실기기 측정(수동 ST-037)으로 확인한다(INC-001)
 * @par 입력
 *   카드 2를 50회 클릭(시작 -200)
 * @par 절차
 *   1. 페이지 안에서 click() 직전부터 누적값 글자가 바뀐 직후까지 시간을 잰다(click은 동기 실행)
 * @par 예상 출력
 *   매번 누적값이 2씩 늘고, 최댓값 ≤ 100ms
 * @see SWR-030
 */
test('ST-037 입력 처리 100ms 이하', async ({ page }) => {
  await open(page, '{"v":1,"total":-200,"status":"playing"}');
  const result = await page.evaluate(() => {
    const button = document.querySelector('button[data-card="2"]') as HTMLButtonElement;
    const shown = document.querySelector('[data-testid="total"]') as HTMLElement;
    let max = 0;
    let updated = 0;
    for (let i = 0; i < 50; i += 1) {
      const before = Number(shown.textContent);
      const start = performance.now();
      button.click();
      max = Math.max(max, performance.now() - start);
      updated += Number(shown.textContent) === before + 2 ? 1 : 0;
    }
    return { max, updated };
  });
  expect(result.updated).toBe(50);
  expect(result.max).toBeLessThanOrEqual(100);
});

/**
 * @test ST-045 여러 기기 동시 사용
 * @brief 목적: 두 기기(브라우저 컨텍스트)가 동시에 써도 서로의 게임에 영향이 없는지 확인한다
 * @par 입력
 *   기기 A: 5, 기기 B: 22
 * @par 절차
 *   1. 독립된 두 컨텍스트로 연다
 *   2. 번갈아 누르고 각자 새로고침한다
 * @par 예상 출력
 *   A 5 진행, B 22 종료, 새로고침 뒤에도 각자 유지
 * @see SWR-041
 */
test('ST-045 두 기기의 게임은 서로 섞이지 않는다', async ({ browser, baseURL }) => {
  const options = { baseURL: baseURL ?? '' };
  const devices = [await browser.newContext(options), await browser.newContext(options)];
  const [a, b] = await Promise.all(devices.map((context) => context.newPage()));
  if (!a || !b) throw new Error('page');
  await a.goto('/');
  await b.goto('/');
  await press(a, [5]);
  await press(b, [22]);
  await a.reload();
  await b.reload();
  await expect(total(a)).toHaveText('5');
  await expect(total(b)).toHaveText('22');
  await expect(over(b)).toBeVisible();
  await Promise.all(devices.map((context) => context.close()));
});

/**
 * @test ST-050 서버로 상태를 보내지 않음
 * @brief 목적: 처음 화면을 받은 뒤 게임을 진행해도 서버로 가는 요청이 없는지 확인한다
 * @par 입력
 *   화면을 연 뒤 5, 6, NEW, 22
 * @par 절차
 *   1. 연 뒤부터 요청을 기록한다
 *   2. 버튼을 누른다
 * @par 예상 출력
 *   기록된 요청 0건
 * @see SWR-055, SWR-013
 */
test('ST-050 게임 중 서버 요청이 없다', async ({ page }) => {
  await open(page);
  await expect(total(page)).toHaveText('0');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
  await press(page, [5, 6, 'NEW', 22]);
  await expect(over(page)).toBeVisible();
  expect(requests).toEqual([]);
});

/**
 * @test ST-056 쓰기 실패 때 이전 저장값 정리
 * @brief 목적: 저장된 게임이 있는데 쓰기만 실패하면 이전 값을 지워, 다시 열 때 새 게임으로 시작하는지 확인한다
 * @par 입력
 *   저장값 42 진행, setItem만 예외를 던지는 브라우저, 카드 3
 * @par 절차
 *   1. 저장값 42로 연다(42 표시)
 *   2. setItem만 예외를 던지게 바꾸고 카드 3을 누른다
 *   3. 같은 조건으로 새로고침한다
 * @par 예상 출력
 *   카드 뒤 45, 새로고침 뒤 0(이전 값 삭제), 페이지 오류 0건
 * @see SWR-026, SWR-011
 */
test('ST-056 쓰기가 실패하면 이전 저장값을 지운다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, '{"v":1,"total":42,"status":"playing"}');
  await expect(total(page)).toHaveText('42');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await press(page, [3]);
  await expect(total(page)).toHaveText('45');
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.reload();
  await expect(total(page)).toHaveText('0');
  expect(errors).toEqual([]);
});

/**
 * @test ST-059 쓰기·지우기 모두 실패(보장 범위 밖)
 * @brief 목적: 쓰기와 지우기가 모두 막히고 읽기만 되면 다시 열 때 이전 값으로 시작하는지(SWR-043 제한) 확인한다
 * @par 입력
 *   저장값 42 진행, setItem·removeItem이 예외를 던지는 브라우저, 카드 3
 * @par 절차
 *   1. 저장값 42로 연다
 *   2. setItem·removeItem을 막고 카드 3을 누른다
 *   3. 같은 조건으로 새로고침한다
 * @par 예상 출력
 *   카드 뒤 45, 새로고침 뒤 42(이전 값), 페이지 오류 0건
 * @see SWR-043
 */
test('ST-059 쓰기·지우기가 모두 막히면 이전 값으로 시작한다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, '{"v":1,"total":42,"status":"playing"}');
  const block = (): boolean => {
    const deny = (): never => {
      throw new DOMException('denied', 'SecurityError');
    };
    Storage.prototype.setItem = deny;
    Storage.prototype.removeItem = deny;
    return true;
  };
  await page.evaluate(block);
  await press(page, [3]);
  await expect(total(page)).toHaveText('45');
  await page.addInitScript(block);
  await page.reload();
  await expect(total(page)).toHaveText('42');
  expect(errors).toEqual([]);
});
