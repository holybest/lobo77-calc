// CMP-app 흐름 제어. 시작 상태를 정하고 입력을 규칙·저장소·화면으로 잇는다.
// IF-101(game), IF-102(store), IF-103(ui)만 사용한다.
// 추적: SWR-005, 007, 008, 009, 010, 011, 012, 013, 026 / DD-app.controller
import { applyCard, isConsistent, newGame, type Card, type GameState } from '../game';
import type { GameStore, LoadResult } from '../store';
import type { GameView } from '../ui';

export interface AppDeps {
  readonly view: GameView;
  readonly store: GameStore;
}

interface Initial {
  readonly state: GameState;
  readonly discard: boolean;
}

function initialFrom(load: LoadResult): Initial {
  let initial: Initial = { state: newGame(), discard: load.kind === 'invalid' };
  if (load.kind === 'found') {
    const usable = isConsistent(load.state);
    initial = { state: usable ? load.state : newGame(), discard: !usable };
  }
  return initial;
}

function persist(store: GameStore, state: GameState): boolean {
  const saved = store.save(state);
  const cleaned = saved.ok ? true : store.clear().ok;
  return saved.ok && cleaned;
}

export function startApp({ view, store }: AppDeps): boolean {
  const initial = initialFrom(store.load());
  let current = initial.state;
  const discarded = initial.discard ? store.clear().ok : true;
  const show = (next: GameState, changed: boolean): boolean => {
    const persisted = changed ? persist(store, next) : true;
    current = next;
    return view.render(current) && persisted;
  };
  view.onCard((card: Card) => {
    const next = applyCard(current, card);
    return show(next, next !== current);
  });
  view.onNew(() => show(newGame(), true));
  return view.render(current) && discarded;
}
