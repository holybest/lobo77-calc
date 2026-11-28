// 저장 문자열 ↔ 게임 상태 변환과 형식 검사(DD-store.codec, CMP-store 내부 전용).
// 규칙 일관성(SWR-012의 규칙 부분)은 CMP-app이 IF-101로 확인한다.
// 추적: SWR-009, 010, 012
import type { GameState } from '../game';

const FORMAT_VERSION = 1;

export type DecodeResult = { ok: true; state: GameState } | { ok: false };

export function encodeState(state: GameState): string {
  return JSON.stringify({ v: FORMAT_VERSION, total: state.total, status: state.status });
}

function parseJson(text: string): unknown {
  let value: unknown = undefined;
  try {
    value = JSON.parse(text);
  } catch {
    value = undefined;
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function decodeState(text: string): DecodeResult {
  const value = parseJson(text);
  let result: DecodeResult = { ok: false };
  if (
    isRecord(value) &&
    value['v'] === FORMAT_VERSION &&
    Number.isInteger(value['total']) &&
    (value['status'] === 'playing' || value['status'] === 'over')
  ) {
    result = { ok: true, state: { total: value['total'] as number, status: value['status'] } };
  }
  return result;
}
