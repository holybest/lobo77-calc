import { describe, expect, it } from 'vitest';
import { CARDS, applyCard, isConsistent, newGame, type Card, type GameState } from '../../src/game';

const playing = (total: number): GameState => ({ total, status: 'playing' });
const over = (total: number): GameState => ({ total, status: 'over' });

describe('CMP-game rules', () => {
  /**
   * @test UT-game-001 새 게임
   * @brief 목적: 새 게임이 누적값 0, 진행 상태로 시작하는지 확인한다
   * @par 입력
   *   없음
   * @par 절차
   *   1. newGame을 호출한다
   * @par 예상 출력
   *   {total: 0, status: 'playing'}
   * @see SWR-005, DD-game.rules
   */
  it('UT-game-001 새 게임은 0, 진행 상태', () => {
    expect(newGame()).toEqual(playing(0));
  });

  /**
   * @test UT-game-002 양수 카드 16종 더하기
   * @brief 목적: 양수 카드마다 정확히 그 값을 더하는지 확인한다(동등 분할: 카드 클래스)
   * @par 입력
   *   시작값 -100(종료값에 닿지 않음), 양수 카드 16종
   * @par 절차
   *   1. 카드마다 applyCard(playing(-100), card)를 호출한다
   * @par 예상 출력
   *   total = -100 + card, status = 'playing'
   * @see SWR-001, DD-game.rules
   */
  it('UT-game-002 양수 카드 16종을 더한다', () => {
    const positives = CARDS.filter((card) => card > 0);
    expect(positives).toHaveLength(16);
    for (const card of positives) {
      expect(applyCard(playing(-100), card)).toEqual(playing(-100 + card));
    }
  });

  /**
   * @test UT-game-003 -10 카드 빼기
   * @brief 목적: -10 카드가 10을 빼고, 음수 결과도 그대로 두는지 확인한다(경계값: 0)
   * @par 입력
   *   (30, -10), (0, -10)
   * @par 절차
   *   1. 각 시작값에 applyCard로 -10을 적용한다
   * @par 예상 출력
   *   20 진행, -10 진행
   * @see SWR-002, DD-game.rules
   */
  it('UT-game-003 -10 카드는 10을 빼고 음수를 허용한다', () => {
    expect(applyCard(playing(30), -10)).toEqual(playing(20));
    expect(applyCard(playing(0), -10)).toEqual(playing(-10));
  });

  /**
   * @test UT-game-004 종료값 6개
   * @brief 목적: 11·22·33·44·55·66에 정확히 닿으면 종료되는지 확인한다(동등 분할)
   * @par 입력
   *   (6,5), (20,2), (30,3), (40,4), (50,5), (60,6)
   * @par 절차
   *   1. 각 쌍에 applyCard를 호출한다
   * @par 예상 출력
   *   11, 22, 33, 44, 55, 66 각각 종료 상태
   * @see SWR-006, DD-game.rules
   */
  it('UT-game-004 종료값 6개에 닿으면 종료', () => {
    const cases: [number, Card, number][] = [
      [6, 5, 11],
      [20, 2, 22],
      [30, 3, 33],
      [40, 4, 44],
      [50, 5, 55],
      [60, 6, 66],
    ];
    for (const [start, card, total] of cases) {
      expect(applyCard(playing(start), card)).toEqual(over(total));
    }
  });

  /**
   * @test UT-game-005 77 경계
   * @brief 목적: 77 바로 아래는 진행, 77과 그 이상은 종료인지 확인한다(경계값 분석)
   * @par 입력
   *   (70,6), (70,7), (70,76)
   * @par 절차
   *   1. 각 쌍에 applyCard를 호출한다
   * @par 예상 출력
   *   76 진행, 77 종료, 146 종료
   * @see SWR-006, DD-game.rules
   */
  it('UT-game-005 77 이상이면 종료, 76은 진행', () => {
    expect(applyCard(playing(70), 6)).toEqual(playing(76));
    expect(applyCard(playing(70), 7)).toEqual(over(77));
    expect(applyCard(playing(70), 76)).toEqual(over(146));
  });

  /**
   * @test UT-game-006 빼기로 종료값 도달
   * @brief 목적: -10으로 종료값에 닿아도 종료되고, 아니면 진행인지 확인한다
   * @par 입력
   *   (21,-10), (12,-10)
   * @par 절차
   *   1. 각 쌍에 applyCard를 호출한다
   * @par 예상 출력
   *   11 종료, 2 진행
   * @see SWR-006, DD-game.rules
   */
  it('UT-game-006 빼기로 종료값에 닿아도 종료', () => {
    expect(applyCard(playing(21), -10)).toEqual(over(11));
    expect(applyCard(playing(12), -10)).toEqual(playing(2));
  });

  /**
   * @test UT-game-007 종료 중 입력 무시
   * @brief 목적: 종료 상태에서는 어떤 카드도 상태를 바꾸지 않는지 확인한다(상태 전이)
   * @par 입력
   *   over(11)에 카드 2, -10
   * @par 절차
   *   1. 각 카드로 applyCard를 호출한다
   * @par 예상 출력
   *   over(11) 그대로
   * @see SWR-007, DD-game.rules
   */
  it('UT-game-007 종료 상태에서는 카드가 반영되지 않는다', () => {
    expect(applyCard(over(11), 2)).toEqual(over(11));
    expect(applyCard(over(11), -10)).toEqual(over(11));
  });

  /**
   * @test UT-game-008 입력 상태 불변
   * @brief 목적: applyCard가 입력 객체를 바꾸지 않는지(한 번 호출에 한 번만 반영) 확인한다
   * @par 입력
   *   playing(20), 카드 5
   * @par 절차
   *   1. applyCard를 호출한다
   *   2. 원래 객체를 확인한다
   * @par 예상 출력
   *   원래 객체는 playing(20) 그대로, 결과는 playing(25)
   * @see SWR-024, DD-game.rules
   */
  it('UT-game-008 입력 상태를 바꾸지 않는다', () => {
    const before = playing(20);
    const after = applyCard(before, 5);
    expect(before).toEqual(playing(20));
    expect(after).toEqual(playing(25));
  });

  /**
   * @test UT-game-009 상태 일관성 결정표
   * @brief 목적: 누적값과 상태가 종료 규칙에 맞는지 판정하는지 확인한다(결정표)
   * @par 입력
   *   (11,over), (11,playing), (10,playing), (10,over), (77,over), (1.5,playing)
   * @par 절차
   *   1. 각 상태로 isConsistent를 호출한다
   * @par 예상 출력
   *   참, 거짓, 참, 거짓, 참, 거짓
   * @see SWR-012, DD-game.rules
   */
  it('UT-game-009 상태 일관성을 판정한다', () => {
    expect(isConsistent(over(11))).toBe(true);
    expect(isConsistent(playing(11))).toBe(false);
    expect(isConsistent(playing(10))).toBe(true);
    expect(isConsistent(over(10))).toBe(false);
    expect(isConsistent(over(77))).toBe(true);
    expect(isConsistent(playing(1.5))).toBe(false);
  });

  /**
   * @test UT-game-010 카드 목록
   * @brief 목적: 카드가 17종이고 화면 순서가 정해진 대로인지 확인한다
   * @par 입력
   *   CARDS
   * @par 절차
   *   1. CARDS를 읽는다
   * @par 예상 출력
   *   [2,3,4,5,6,7,8,9,10,-10,11,22,33,44,55,66,76]
   * @see SWR-003, DD-game.rules
   */
  it('UT-game-010 카드는 17종, 화면 순서', () => {
    expect(CARDS).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, -10, 11, 22, 33, 44, 55, 66, 76]);
  });
});
