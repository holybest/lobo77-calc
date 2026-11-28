// CMP-game 게임 규칙(IF-101). 순수 함수만 둔다.
// 추적: SWR-001, 002, 003, 005, 006, 007, 008, 012, 024 / DD-game.rules

export type Card = -10 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 22 | 33 | 44 | 55 | 66 | 76;
export type GameStatus = 'playing' | 'over';
export interface GameState {
  readonly total: number;
  readonly status: GameStatus;
}

/** 화면 순서대로 나열한 카드 17종 */
export const CARDS: readonly Card[] = Object.freeze([
  2, 3, 4, 5, 6, 7, 8, 9, 10, -10, 11, 22, 33, 44, 55, 66, 76,
]);

const EXACT_END_VALUES: ReadonlySet<number> = new Set([11, 22, 33, 44, 55, 66]);
const END_THRESHOLD = 77;

function isEndValue(total: number): boolean {
  return EXACT_END_VALUES.has(total) || total >= END_THRESHOLD;
}

function statusFor(total: number): GameStatus {
  return isEndValue(total) ? 'over' : 'playing';
}

export function newGame(): GameState {
  return { total: 0, status: 'playing' };
}

export function applyCard(state: GameState, card: Card): GameState {
  let next: GameState = state;
  if (state.status === 'playing') {
    const total = state.total + card;
    next = { total, status: statusFor(total) };
  }
  return next;
}

export function isConsistent(state: GameState): boolean {
  return Number.isInteger(state.total) && state.status === statusFor(state.total);
}
