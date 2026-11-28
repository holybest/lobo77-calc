import { describe, expect, it } from 'vitest';
import { startApp } from '../../src/app';
import type { Card, GameState } from '../../src/game';
import type { GameStore, LoadResult, StoreResult } from '../../src/store';
import type { CardHandler, GameView, NewHandler } from '../../src/ui';

interface FakeView extends GameView {
  rendered: GameState[];
  pressCard(card: Card): boolean;
  pressNew(): boolean;
}

function fakeView(): FakeView {
  let cardHandler: CardHandler = () => false;
  let newHandler: NewHandler = () => false;
  const rendered: GameState[] = [];
  return {
    rendered,
    render: (state) => rendered.push(state) > 0,
    onCard: (handler) => Boolean((cardHandler = handler)),
    onNew: (handler) => Boolean((newHandler = handler)),
    pressCard: (card) => cardHandler(card),
    pressNew: () => newHandler(),
  };
}

function fakeStore(load: LoadResult, saveOk = true): GameStore & { saved: GameState[]; cleared: number } {
  const store = {
    saved: [] as GameState[],
    cleared: 0,
    load: () => load,
    save: (state: GameState): StoreResult => {
      store.saved.push(state);
      return { ok: saveOk };
    },
    clear: (): StoreResult => {
      store.cleared += 1;
      return { ok: true };
    },
  };
  return store;
}

const last = (view: FakeView): GameState | undefined => view.rendered[view.rendered.length - 1];

describe('CMP-app controller', () => {
  /**
   * @test UT-app-001 시작: 저장값 없음·저장소 사용 불가
   * @brief 목적: 저장값이 없거나 저장소를 못 읽으면 새 게임으로 시작하는지 확인한다(결정표)
   * @par 입력
   *   load 결과 empty, unavailable
   * @par 절차
   *   1. 각 결과를 내는 가짜 저장소로 startApp을 호출한다
   * @par 예상 출력
   *   render({0, playing}), clear 0회, startApp 반환값 true
   * @see SWR-005, SWR-011, DD-app.controller
   */
  it('UT-app-001 empty·unavailable이면 새 게임', () => {
    for (const load of [{ kind: 'empty' }, { kind: 'unavailable' }] as LoadResult[]) {
      const view = fakeView();
      const store = fakeStore(load);
      expect(startApp({ view, store })).toBe(true);
      expect(last(view)).toEqual({ total: 0, status: 'playing' });
      expect(store.cleared).toBe(0);
    }
  });

  /**
   * @test UT-app-002 시작: 일관된 저장값 복원
   * @brief 목적: 규칙에 맞는 저장값이면 그 상태로 시작하는지 확인한다
   * @par 입력
   *   found {42, playing}, found {22, over}
   * @par 절차
   *   1. 각 저장값으로 startApp을 호출한다
   * @par 예상 출력
   *   render(저장값 그대로)
   * @see SWR-010, DD-app.controller
   */
  it('UT-app-002 일관된 저장값은 복원한다', () => {
    for (const state of [
      { total: 42, status: 'playing' },
      { total: 22, status: 'over' },
    ] as GameState[]) {
      const view = fakeView();
      startApp({ view, store: fakeStore({ kind: 'found', state }) });
      expect(last(view)).toEqual(state);
    }
  });

  /**
   * @test UT-app-003 시작: 무효·불일치 저장값
   * @brief 목적: 형식이 틀리거나 규칙과 맞지 않는 저장값은 버리고 새 게임으로 시작하는지 확인한다(결정표)
   * @par 입력
   *   invalid, found {11, playing}
   * @par 절차
   *   1. 각 결과로 startApp을 호출한다
   * @par 예상 출력
   *   render({0, playing}), clear 1회
   * @see SWR-012, DD-app.controller
   */
  it('UT-app-003 무효·불일치 저장값은 버리고 새 게임', () => {
    const cases: LoadResult[] = [
      { kind: 'invalid' },
      { kind: 'found', state: { total: 11, status: 'playing' } },
    ];
    for (const load of cases) {
      const view = fakeView();
      const store = fakeStore(load);
      startApp({ view, store });
      expect(last(view)).toEqual({ total: 0, status: 'playing' });
      expect(store.cleared).toBe(1);
    }
  });

  /**
   * @test UT-app-004 카드 입력 흐름
   * @brief 목적: 카드를 누르면 새 상태를 저장하고 그리는지 확인한다
   * @par 입력
   *   empty에서 시작, 카드 5, 카드 6
   * @par 절차
   *   1. startApp 뒤 카드 5, 6을 누른다
   * @par 예상 출력
   *   저장 [{5,playing}, {11,over}], 마지막 그림 {11, over}, 핸들러 반환값 true
   * @see SWR-009, SWR-001, SWR-006, DD-app.controller
   */
  it('UT-app-004 카드를 누르면 저장하고 그린다', () => {
    const view = fakeView();
    const store = fakeStore({ kind: 'empty' });
    startApp({ view, store });
    expect(view.pressCard(5)).toBe(true);
    expect(view.pressCard(6)).toBe(true);
    expect(store.saved).toEqual([
      { total: 5, status: 'playing' },
      { total: 11, status: 'over' },
    ]);
    expect(last(view)).toEqual({ total: 11, status: 'over' });
  });

  /**
   * @test UT-app-005 저장 실패 시 정리
   * @brief 목적: 저장에 실패하면 이전 저장값 삭제를 시도하고, 화면은 정상으로 그리는지 확인한다(오류 추측)
   * @par 입력
   *   save가 ok:false인 저장소, 카드 5
   * @par 절차
   *   1. startApp 뒤 카드 5를 누른다
   * @par 예상 출력
   *   clear 1회, 마지막 그림 {5, playing}
   * @see SWR-026, SWR-011, DD-app.controller
   */
  it('UT-app-005 저장에 실패하면 clear를 시도한다', () => {
    const view = fakeView();
    const store = fakeStore({ kind: 'empty' }, false);
    startApp({ view, store });
    view.pressCard(5);
    expect(store.cleared).toBe(1);
    expect(last(view)).toEqual({ total: 5, status: 'playing' });
  });

  /**
   * @test UT-app-006 종료 중 카드
   * @brief 목적: 종료 상태에서 카드를 누르면 저장하지 않고 같은 상태를 그리는지 확인한다(상태 전이)
   * @par 입력
   *   found {11, over}, 카드 2
   * @par 절차
   *   1. startApp 뒤 카드 2를 누른다
   * @par 예상 출력
   *   저장 0회, 마지막 그림 {11, over}
   * @see SWR-007, DD-app.controller
   */
  it('UT-app-006 종료 중 카드는 저장하지 않는다', () => {
    const view = fakeView();
    const store = fakeStore({ kind: 'found', state: { total: 11, status: 'over' } });
    startApp({ view, store });
    view.pressCard(2);
    expect(store.saved).toEqual([]);
    expect(last(view)).toEqual({ total: 11, status: 'over' });
  });

  /**
   * @test UT-app-007 NEW
   * @brief 목적: NEW를 누르면 0, 진행 상태를 저장하고 그리는지 확인한다
   * @par 입력
   *   found {22, over}, NEW
   * @par 절차
   *   1. startApp 뒤 NEW를 누른다
   * @par 예상 출력
   *   저장 [{0, playing}], 마지막 그림 {0, playing}, 핸들러 반환값 true
   * @see SWR-008, DD-app.controller
   */
  it('UT-app-007 NEW는 새 게임을 저장하고 그린다', () => {
    const view = fakeView();
    const store = fakeStore({ kind: 'found', state: { total: 22, status: 'over' } });
    startApp({ view, store });
    expect(view.pressNew()).toBe(true);
    expect(store.saved).toEqual([{ total: 0, status: 'playing' }]);
    expect(last(view)).toEqual({ total: 0, status: 'playing' });
  });

  /**
   * @test UT-app-008 NEW 저장 실패
   * @brief 목적: NEW 저장이 실패해도 clear를 시도하고 새 게임을 그리는지 확인한다
   * @par 입력
   *   save가 ok:false인 저장소, NEW
   * @par 절차
   *   1. startApp 뒤 NEW를 누른다
   * @par 예상 출력
   *   clear 1회, 마지막 그림 {0, playing}
   * @see SWR-026, SWR-008, DD-app.controller
   */
  it('UT-app-008 NEW 저장 실패도 clear를 시도한다', () => {
    const view = fakeView();
    const store = fakeStore({ kind: 'empty' }, false);
    startApp({ view, store });
    view.pressNew();
    expect(store.cleared).toBe(1);
    expect(last(view)).toEqual({ total: 0, status: 'playing' });
  });
});
