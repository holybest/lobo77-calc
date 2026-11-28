import { beforeEach, describe, expect, it } from 'vitest';
import { startApp } from '../../src/app';
import { CARDS } from '../../src/game';
import { createGameStore, type StorageLike } from '../../src/store';
import { createGameView } from '../../src/ui';

const KEY = 'lobo77-calc/game';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

let root: HTMLElement;

function boot(storage: StorageLike): boolean {
  document.body.innerHTML = '<main id="app"></main>';
  root = document.getElementById('app') as HTMLElement;
  return startApp({ view: createGameView(root, CARDS), store: createGameStore(storage) });
}

const press = (label: string): void => {
  const selector = label === 'NEW' ? 'button[data-new]' : `button[data-card="${label}"]`;
  (root.querySelector(selector) as HTMLButtonElement).click();
};
const shown = (): [string | null, boolean] => [
  root.querySelector('[data-testid="total"]')?.textContent ?? null,
  !(root.querySelector('[data-testid="over"]') as HTMLElement).hidden,
];

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('IT 앱 통합(game + store + ui + app)', () => {
  /**
   * @test IT-001 카드 입력·종료·NEW 흐름
   * @brief 목적: 실제 규칙·화면·흐름 제어를 묶어 카드 클릭부터 종료, NEW까지 IF-101·103이 약속대로 동작하는지 확인한다
   * @par 입력
   *   빈 저장소, 클릭 순서 5, 6, 2, NEW, 22
   * @par 절차
   *   1. 앱을 시작한다
   *   2. 버튼을 순서대로 클릭하며 표시를 읽는다
   * @par 예상 출력
   *   0 → 5 → 11(종료) → 11(종료 유지) → 0 → 22(종료)
   * @see SWR-001, SWR-004, SWR-006, SWR-007, SWR-008, IF-101, IF-103
   */
  it('IT-001 카드 입력부터 종료, NEW까지', () => {
    expect(boot(memoryStorage())).toBe(true);
    expect(shown()).toEqual(['0', false]);
    press('5');
    expect(shown()).toEqual(['5', false]);
    press('6');
    expect(shown()).toEqual(['11', true]);
    press('2');
    expect(shown()).toEqual(['11', true]);
    press('NEW');
    expect(shown()).toEqual(['0', false]);
    press('22');
    expect(shown()).toEqual(['22', true]);
  });

  /**
   * @test IT-002 저장과 복원
   * @brief 목적: IF-102를 거쳐 저장한 게임이 다시 시작할 때 복원되고, 깨진·불일치 값은 새 게임이 되는지 확인한다
   * @par 입력
   *   같은 저장소로 두 번 시작, 깨진 값 "x", 불일치 값 {11, playing}
   * @par 절차
   *   1. 첫 시작에서 -10, 22를 누른다
   *   2. 같은 저장소로 다시 시작한다
   *   3. 깨진 값과 불일치 값으로 각각 시작한다
   * @par 예상 출력
   *   다시 시작하면 12 진행, 깨진 값·불일치 값은 0 진행이고 저장 키가 지워짐
   * @see SWR-009, SWR-010, SWR-012, IF-102
   */
  it('IT-002 저장한 게임을 복원하고, 무효 값은 버린다', () => {
    const storage = memoryStorage();
    boot(storage);
    press('-10');
    press('22');
    boot(storage);
    expect(shown()).toEqual(['12', false]);
    for (const text of ['x', '{"v":1,"total":11,"status":"playing"}']) {
      const broken = memoryStorage({ [KEY]: text });
      boot(broken);
      expect(shown()).toEqual(['0', false]);
      expect(broken.data.has(KEY)).toBe(false);
    }
  });

  /**
   * @test IT-003 저장소 오류
   * @brief 목적: 저장소를 쓰거나 읽을 수 없어도 계산이 정상이고, 쓰기 실패 때 이전 값을 지우는지 확인한다
   * @par 입력
   *   (a) 모든 연산이 예외인 저장소 (b) 쓰기만 예외, 이전 값 42가 있는 저장소
   * @par 절차
   *   1. (a)로 시작해 5, 6, NEW를 누른다
   *   2. (b)로 시작해 카드 3을 누른다
   * @par 예상 출력
   *   (a) 0 → 5 → 11 종료 → 0, 예외 없음 (b) 45 진행이 표시되고 이전 값이 지워짐
   * @see SWR-011, SWR-026, IF-102
   */
  it('IT-003 저장소 오류에도 계산은 정상', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    boot(broken);
    press('5');
    press('6');
    expect(shown()).toEqual(['11', true]);
    press('NEW');
    expect(shown()).toEqual(['0', false]);

    const writeFails = memoryStorage({ [KEY]: '{"v":1,"total":42,"status":"playing"}' });
    writeFails.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    boot(writeFails);
    press('3');
    expect(shown()).toEqual(['45', false]);
    expect(writeFails.data.has(KEY)).toBe(false);
  });
});
