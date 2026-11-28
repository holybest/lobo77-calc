// CMP-store 게임 상태 저장소(IF-102). 브라우저 저장소 예외는 여기서만 잡아 결과 값으로 바꾼다.
// 추적: SWR-009, 010, 011, 012, 026, 043, 055 / DD-store.gameStore
import type { GameState } from '../game';
import { decodeState, encodeState } from './codec';

/** 브라우저 localStorage에서 쓰는 연산만 모은 작은 인터페이스(시험 때 가짜로 대체) */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadResult =
  { kind: 'found'; state: GameState } | { kind: 'empty' } | { kind: 'invalid' } | { kind: 'unavailable' };

export interface StoreResult {
  readonly ok: boolean;
}

export interface GameStore {
  load(): LoadResult;
  save(state: GameState): StoreResult;
  clear(): StoreResult;
}

const STORAGE_KEY = 'lobo77-calc/game';

function readText(storage: StorageLike): { ok: true; text: string | null } | { ok: false } {
  let result: { ok: true; text: string | null } | { ok: false } = { ok: false };
  try {
    result = { ok: true, text: storage.getItem(STORAGE_KEY) };
  } catch {
    result = { ok: false };
  }
  return result;
}

function toLoadResult(text: string | null): LoadResult {
  const decoded = text === null ? null : decodeState(text);
  let result: LoadResult = { kind: 'empty' };
  if (decoded !== null) {
    result = decoded.ok ? { kind: 'found', state: decoded.state } : { kind: 'invalid' };
  }
  return result;
}

function attempt(action: () => void): StoreResult {
  let ok = true;
  try {
    action();
  } catch {
    ok = false;
  }
  return { ok };
}

export function createGameStore(storage: StorageLike): GameStore {
  const store: GameStore = {
    load: () => {
      const read = readText(storage);
      return read.ok ? toLoadResult(read.text) : { kind: 'unavailable' };
    },
    save: (state) => attempt(() => storage.setItem(STORAGE_KEY, encodeState(state))),
    clear: () => attempt(() => storage.removeItem(STORAGE_KEY)),
  };
  return store;
}
