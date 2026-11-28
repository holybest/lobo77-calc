import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CARDS } from '../../src/game';
import { createGameView } from '../../src/ui';

let root: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '<main id="app"></main>';
  root = document.getElementById('app') as HTMLElement;
});

const totalText = (): string | null => root.querySelector('[data-testid="total"]')?.textContent ?? null;
const overVisible = (): boolean => !(root.querySelector('[data-testid="over"]') as HTMLElement).hidden;

describe('CMP-ui game view', () => {
  /**
   * @test UT-ui-001 버튼 구성
   * @brief 목적: 카드 버튼 17개(값·순서)와 NEW 1개만 있고 다른 입력 요소가 없는지 확인한다
   * @par 입력
   *   CARDS로 만든 화면
   * @par 절차
   *   1. createGameView를 호출한다
   *   2. button, input, select, textarea 요소를 센다
   * @par 예상 출력
   *   카드 버튼 글자 = CARDS 순서, NEW 버튼 1개, input·select·textarea 0개
   * @see SWR-003, DD-ui.view
   */
  it('UT-ui-001 카드 17개와 NEW만 있다', () => {
    createGameView(root, CARDS);
    const cards = [...root.querySelectorAll<HTMLButtonElement>('button[data-card]')].map(
      (b) => b.textContent,
    );
    expect(cards).toEqual(CARDS.map(String));
    expect(root.querySelectorAll('button[data-new]')).toHaveLength(1);
    expect(root.querySelectorAll('button')).toHaveLength(18);
    expect(root.querySelectorAll('input, select, textarea')).toHaveLength(0);
  });

  /**
   * @test UT-ui-002 누적값과 종료 표시
   * @brief 목적: 누적값을 음수에만 부호를 붙여 표시하고, 종료 표시를 상태에 맞게 보이는지 확인한다
   * @par 입력
   *   (25, playing), (-10, playing), (0, playing), (11, over)
   * @par 절차
   *   1. 각 상태로 render를 호출하고 표시를 읽는다
   * @par 예상 출력
   *   "25" 숨김, "-10" 숨김, "0" 숨김, "11" 보임. render 반환값 true
   * @see SWR-004, SWR-006, DD-ui.view
   */
  it('UT-ui-002 누적값과 종료 표시를 그린다', () => {
    const view = createGameView(root, CARDS);
    expect(view.render({ total: 25, status: 'playing' })).toBe(true);
    expect([totalText(), overVisible()]).toEqual(['25', false]);
    view.render({ total: -10, status: 'playing' });
    expect([totalText(), overVisible()]).toEqual(['-10', false]);
    view.render({ total: 0, status: 'playing' });
    expect([totalText(), overVisible()]).toEqual(['0', false]);
    view.render({ total: 11, status: 'over' });
    expect([totalText(), overVisible()]).toEqual(['11', true]);
    expect(root.dataset['status']).toBe('over');
  });

  /**
   * @test UT-ui-003 클릭 한 번에 호출 한 번
   * @brief 목적: 카드·NEW 클릭 한 번이 핸들러를 정확히 한 번 부르는지 확인한다
   * @par 입력
   *   카드 22 클릭, NEW 클릭
   * @par 절차
   *   1. onCard, onNew에 가짜 핸들러를 등록한다
   *   2. 버튼을 한 번씩 클릭한다
   * @par 예상 출력
   *   onCard(22) 1회, onNew 1회, 등록 반환값 true
   * @see SWR-024, DD-ui.view
   */
  it('UT-ui-003 클릭 한 번에 핸들러 한 번', () => {
    const view = createGameView(root, CARDS);
    const onCard = vi.fn(() => true);
    const onNew = vi.fn(() => true);
    expect(view.onCard(onCard)).toBe(true);
    expect(view.onNew(onNew)).toBe(true);
    (root.querySelector('button[data-card="22"]') as HTMLButtonElement).click();
    (root.querySelector('button[data-new]') as HTMLButtonElement).click();
    expect(onCard).toHaveBeenCalledTimes(1);
    expect(onCard).toHaveBeenCalledWith(22);
    expect(onNew).toHaveBeenCalledTimes(1);
  });

  /**
   * @test UT-ui-004 숫자 키 무시
   * @brief 목적: 키보드 숫자 키가 입력으로 쓰이지 않는지 확인한다
   * @par 입력
   *   document에 keydown "5"
   * @par 절차
   *   1. 핸들러를 등록한다
   *   2. keydown 이벤트를 보낸다
   * @par 예상 출력
   *   핸들러 호출 0회
   * @see SWR-003, DD-ui.view
   */
  it('UT-ui-004 숫자 키는 무시한다', () => {
    const view = createGameView(root, CARDS);
    const onCard = vi.fn(() => true);
    view.onCard(onCard);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '5' }));
    expect(onCard).not.toHaveBeenCalled();
  });

  /**
   * @test UT-ui-005 핸들러 등록 전 클릭
   * @brief 목적: 핸들러를 등록하기 전에 눌러도 오류 없이 무시하는지 확인한다(오류 추측)
   * @par 입력
   *   핸들러 없이 카드·NEW 클릭
   * @par 절차
   *   1. 화면만 만들고 버튼을 클릭한다
   * @par 예상 출력
   *   예외 없음
   * @see SWR-024, DD-ui.view
   */
  it('UT-ui-005 핸들러가 없어도 클릭은 안전하다', () => {
    createGameView(root, CARDS);
    expect(() => {
      (root.querySelector('button[data-card="2"]') as HTMLButtonElement).click();
      (root.querySelector('button[data-new]') as HTMLButtonElement).click();
    }).not.toThrow();
  });
});
