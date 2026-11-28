#!/usr/bin/env bash
# 개발 컨테이너 안에서 명령을 실행한다. 로컬과 CI가 같이 쓴다(ADR-0004, ADR-0006).
# 서버와 같은 자원 제한(CPU 2, 메모리 2GB)을 걸고, 호스트 사용자 UID/GID로 실행해 작업 폴더 권한을 맞춘다.
# 사용: scripts/dev.sh npm test   /   LOBO77_DOCKER_ARGS="--network x" scripts/dev.sh npx playwright test
set -euo pipefail
image="${LOBO77_DEV_IMAGE:-lobo77-dev:local}"
tty=()
if [ -t 0 ] && [ -t 1 ]; then tty=(-it); fi
read -r -a extra <<< "${LOBO77_DOCKER_ARGS:-}"
exec docker run --rm "${tty[@]}" "${extra[@]}" --cpus=2 --memory=2g --memory-swap=4g --ipc=host \
  --user "$(id -u):$(id -g)" -e HOME=/tmp/home -e npm_config_update_notifier=false \
  -e CI="${CI:-}" -e GITHUB_HEAD_REF="${GITHUB_HEAD_REF:-}" -e BASE_URL="${BASE_URL:-}" \
  -v "$(pwd)":/workspace -w /workspace "$image" "$@"
