import { describe, expect, it } from 'vitest';
import { createGameStore, type StorageLike } from '../../src/store';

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

const failing: StorageLike = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};

describe('CMP-store game store', () => {
  /**
   * @test UT-store-001 빈 저장소 읽기
   * @brief 목적: 저장된 게임이 없으면 empty를 돌려주는지 확인한다
   * @par 입력
   *   빈 메모리 저장소
   * @par 절차
   *   1. load를 호출한다
   * @par 예상 출력
   *   {kind: 'empty'}
   * @see SWR-005, DD-store.gameStore
   */
  it('UT-store-001 빈 저장소는 empty', () => {
    expect(createGameStore(memoryStorage()).load()).toEqual({ kind: 'empty' });
  });

  /**
   * @test UT-store-002 저장 후 읽기
   * @brief 목적: 저장한 상태를 그대로 읽어 오는지 확인한다
   * @par 입력
   *   {total: 22, status: 'over'}
   * @par 절차
   *   1. save를 호출한다
   *   2. load를 호출한다
   * @par 예상 출력
   *   save는 ok:true, load는 found와 같은 상태, 저장 형식은 {"v":1,"total":22,"status":"over"}
   * @see SWR-009, SWR-010, DD-store.gameStore
   */
  it('UT-store-002 저장한 상태를 그대로 읽는다', () => {
    const storage = memoryStorage();
    const store = createGameStore(storage);
    expect(store.save({ total: 22, status: 'over' })).toEqual({ ok: true });
    expect(storage.data.get(KEY)).toBe('{"v":1,"total":22,"status":"over"}');
    expect(store.load()).toEqual({ kind: 'found', state: { total: 22, status: 'over' } });
  });

  /**
   * @test UT-store-003 형식 오류
   * @brief 목적: 형식이 다른 저장값을 invalid로 판정하는지 확인한다(동등 분할: 오류 종류)
   * @par 입력
   *   JSON 아님, 객체 아님, v≠1, total 소수, total 문자열, status 미상
   * @par 절차
   *   1. 각 값을 저장소에 넣고 load를 호출한다
   * @par 예상 출력
   *   모두 {kind: 'invalid'}
   * @see SWR-012, DD-store.codec
   */
  it('UT-store-003 형식이 다르면 invalid', () => {
    const bad = [
      'not json',
      '42',
      'null',
      '{"v":2,"total":1,"status":"playing"}',
      '{"v":1,"total":1.5,"status":"playing"}',
      '{"v":1,"total":"1","status":"playing"}',
      '{"v":1,"total":1,"status":"paused"}',
    ];
    for (const text of bad) {
      expect(createGameStore(memoryStorage({ [KEY]: text })).load()).toEqual({ kind: 'invalid' });
    }
  });

  /**
   * @test UT-store-004 읽기 예외
   * @brief 목적: 저장소를 읽을 수 없으면 예외 대신 unavailable을 돌려주는지 확인한다(오류 추측)
   * @par 입력
   *   getItem이 예외를 던지는 저장소
   * @par 절차
   *   1. load를 호출한다
   * @par 예상 출력
   *   {kind: 'unavailable'}
   * @see SWR-011, DD-store.gameStore
   */
  it('UT-store-004 읽기 예외는 unavailable', () => {
    expect(createGameStore(failing).load()).toEqual({ kind: 'unavailable' });
  });

  /**
   * @test UT-store-005 쓰기 예외
   * @brief 목적: 쓰기에 실패하면 예외 대신 ok:false를 돌려주는지 확인한다
   * @par 입력
   *   setItem이 예외를 던지는 저장소
   * @par 절차
   *   1. save를 호출한다
   * @par 예상 출력
   *   {ok: false}
   * @see SWR-011, SWR-026, DD-store.gameStore
   */
  it('UT-store-005 쓰기 예외는 ok:false', () => {
    expect(createGameStore(failing).save({ total: 1, status: 'playing' })).toEqual({ ok: false });
  });

  /**
   * @test UT-store-006 삭제 정상·예외
   * @brief 목적: clear가 저장값을 지우고, 실패하면 ok:false를 돌려주는지 확인한다
   * @par 입력
   *   저장값이 있는 저장소, removeItem이 예외를 던지는 저장소
   * @par 절차
   *   1. 각각 clear를 호출한다
   * @par 예상 출력
   *   정상: ok:true, 저장값 없음. 예외: ok:false
   * @see SWR-026, SWR-043, DD-store.gameStore
   */
  it('UT-store-006 clear 정상과 예외', () => {
    const storage = memoryStorage({ [KEY]: '{"v":1,"total":1,"status":"playing"}' });
    expect(createGameStore(storage).clear()).toEqual({ ok: true });
    expect(storage.data.has(KEY)).toBe(false);
    expect(createGameStore(failing).clear()).toEqual({ ok: false });
  });
});
