import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = join(process.cwd(), 'scripts/server/lobo77-deploy');

interface Fake {
  pull?: number;
  run?: number;
  version?: string;
  previous?: boolean;
}

const DIGEST = 'sha256:' + 'a'.repeat(64);

/** 가짜 docker·curl을 PATH 앞에 두고 배포 스크립트를 실행한다. docker 호출은 로그 파일에 남긴다. */
function deploy(input: string, fake: Fake = {}): { code: number; out: string; calls: string } {
  const tag = input.split(' ')[0] ?? '';
  const dir = mkdtempSync(join(tmpdir(), 'deploy-'));
  const log = join(dir, 'calls.log');
  writeFileSync(log, '');
  const docker = `#!/bin/sh
echo "docker $*" >> "${log}"
case "$1" in
  pull) exit ${fake.pull ?? 0} ;;
  run) exit ${fake.run ?? 0} ;;
  inspect) exit ${fake.previous ? 0 : 1} ;;
  *) exit 0 ;;
esac
`;
  const curl = `#!/bin/sh
case "$*" in
  *version.json*) echo '{"version":"${fake.version ?? tag}"}' ;;
  *) echo '<main id="app"></main>' ;;
esac
`;
  for (const [name, body] of [
    ['docker', docker],
    ['curl', curl],
  ]) {
    writeFileSync(join(dir, name as string), body as string);
    chmodSync(join(dir, name as string), 0o755);
  }
  const result = spawnSync(SCRIPT, [], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${dir}:${process.env['PATH']}`,
      SSH_ORIGINAL_COMMAND: input,
      LOBO77_CHECK_TRIES: '2',
    },
  });
  return { code: result.status ?? -1, out: result.stdout, calls: readFileSync(log, 'utf8') };
}

describe('IT 배포 스크립트(IF-005)', () => {
  /**
   * @test IT-005a 정상 배포
   * @brief 목적: 올바른 태그면 이미지 받기, 실행 교체, 첫 화면·버전 확인을 차례로 하고 성공하는지 확인한다
   * @par 입력
   *   태그 v1.2.3과 이미지 digest, 가짜 docker·curl 모두 정상
   * @par 절차
   *   1. 배포 스크립트를 실행한다
   * @par 예상 출력
   *   종료 코드 0, STEP pull·replace·check-root·check-version 모두 OK, digest로 받음, 제한 옵션(메모리 128m, 읽기 전용, 재시작)으로 실행
   * @see SWR-021, SWR-033, IF-005
   */
  it('IT-005a 정상 태그는 네 단계 모두 OK', () => {
    const { code, out, calls } = deploy(`v1.2.3 ${DIGEST}`);
    expect(code).toBe(0);
    for (const name of ['pull', 'replace', 'check-root', 'check-version']) {
      expect(out).toContain(`STEP ${name} OK`);
    }
    expect(calls).toContain(
      `docker pull --quiet --platform linux/amd64 ghcr.io/holybest/lobo77-calc@${DIGEST}`,
    );
    expect(calls).toMatch(/docker run .*--restart unless-stopped .*--read-only .*--memory 128m/);
  });

  /**
   * @test IT-005b 잘못된 태그
   * @brief 목적: 형식이 틀린 입력(명령 주입 시도 포함)은 아무것도 바꾸지 않고 거부하는지 확인한다
   * @par 입력
   *   'v1-test', 'v1.2.3; rm -rf /', '', digest 없음, digest 형식 오류, digest 뒤 명령 끼워 넣기
   * @par 절차
   *   1. 각 입력으로 배포 스크립트를 실행한다
   * @par 예상 출력
   *   종료 코드 2, STEP input FAIL, docker 호출 0회
   * @see SWR-020, SWR-056, IF-005
   */
  it('IT-005b 잘못된 태그는 거부하고 아무것도 바꾸지 않는다', () => {
    for (const input of [
      'v1-test',
      'v1.2.3; rm -rf /',
      '',
      'v1.2.3',
      `v1.2.3 sha256:xyz`,
      `v1.2.3 ${DIGEST}; id`,
    ]) {
      const { code, out, calls } = deploy(input);
      expect(code).toBe(2);
      expect(out).toContain('STEP input FAIL');
      expect(calls).toBe('');
    }
  });

  /**
   * @test IT-005c 이미지 받기 실패
   * @brief 목적: 이미지를 받지 못하면 실행 중인 것을 건드리지 않고 실패하는지 확인한다
   * @par 입력
   *   태그 v9.9.9, 가짜 docker pull 실패
   * @par 절차
   *   1. 배포 스크립트를 실행한다
   * @par 예상 출력
   *   종료 코드 3, STEP pull FAIL, docker rm·run 호출 없음
   * @see SWR-022, IF-005
   */
  it('IT-005c 이미지를 받지 못하면 종료 코드 3', () => {
    const { code, out, calls } = deploy(`v9.9.9 ${DIGEST}`, { pull: 1 });
    expect(code).toBe(3);
    expect(out).toContain('STEP pull FAIL');
    expect(calls).not.toMatch(/docker (rm|run)/);
  });

  /**
   * @test IT-005d 확인 실패
   * @brief 목적: 실행 교체 실패나 버전 불일치를 실패로 끝내는지 확인한다
   * @par 입력
   *   (a) docker run 실패 (b) 버전 조회가 다른 태그를 돌려줌
   * @par 절차
   *   1. 각 조건으로 배포 스크립트를 실행한다
   * @par 예상 출력
   *   (a) 종료 코드 4, STEP replace FAIL (b) 종료 코드 4, STEP check-version FAIL
   * @see SWR-022, IF-005
   */
  it('IT-005d 교체·확인 실패는 종료 코드 4', () => {
    const replaceFails = deploy(`v1.0.0 ${DIGEST}`, { run: 1 });
    expect(replaceFails.code).toBe(4);
    expect(replaceFails.out).toContain('STEP replace FAIL');
    const wrongVersion = deploy(`v1.0.0 ${DIGEST}`, { version: 'v0.9.0' });
    expect(wrongVersion.code).toBe(4);
    expect(wrongVersion.out).toContain('STEP check-version FAIL');
  });

  /**
   * @test IT-005e 확인 실패 시 되돌리기
   * @brief 목적: 이전 컨테이너가 있을 때 새 버전 확인에 실패하면 이전 컨테이너로 되돌리는지 확인한다
   * @par 입력
   *   태그 v1.0.0과 digest, 이전 컨테이너 있음, 버전 조회가 다른 태그를 돌려줌
   * @par 절차
   *   1. 배포 스크립트를 실행한다
   * @par 예상 출력
   *   종료 코드 4, STEP check-version FAIL, STEP rollback OK, 이전 컨테이너 이름 복구와 시작 호출
   * @see SWR-022, IF-005
   */
  it('IT-005e 확인에 실패하면 이전 컨테이너로 되돌린다', () => {
    const { code, out, calls } = deploy(`v1.0.0 ${DIGEST}`, { version: 'v0.9.0', previous: true });
    expect(code).toBe(4);
    expect(out).toContain('STEP check-version FAIL');
    expect(out).toContain('STEP rollback OK');
    expect(calls).toMatch(/docker rename lobo77-web lobo77-web-prev/);
    expect(calls).toMatch(/docker rename lobo77-web-prev lobo77-web/);
    expect(calls).toMatch(/docker start lobo77-web/);
  });

  /**
   * @test IT-005f 성공 시 이전 컨테이너 정리
   * @brief 목적: 새 버전 확인에 성공하면 이전 컨테이너를 지우는지 확인한다
   * @par 입력
   *   태그 v1.0.1과 digest, 이전 컨테이너 있음, 모든 확인 정상
   * @par 절차
   *   1. 배포 스크립트를 실행한다
   * @par 예상 출력
   *   종료 코드 0, 이전 컨테이너를 멈춘 뒤 교체, 성공 뒤 이전 컨테이너 삭제
   * @see SWR-021, IF-005
   */
  it('IT-005f 성공하면 이전 컨테이너를 정리한다', () => {
    const { code, calls } = deploy(`v1.0.1 ${DIGEST}`, { previous: true });
    expect(code).toBe(0);
    expect(calls).toMatch(/docker stop lobo77-web-prev/);
    expect(calls).toMatch(/docker rm -f lobo77-web-prev/);
  });
});
