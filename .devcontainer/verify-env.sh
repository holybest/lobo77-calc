#!/usr/bin/env bash
# 개발 컨테이너 안의 도구가 모두 실행되는지 확인한다. 실패한 도구가 있으면 종료 코드 1.
# 추적: SWR-016, SWR-051 / ADR-0004
set -u
fail=0
check() {
  local name="$1"; shift
  local out rc
  out="$("$@" 2>&1)"; rc=$?
  if [ "$rc" -eq 0 ]; then
    printf 'OK    %-10s %s\n' "$name" "${out%%$'\n'*}"
  else
    printf 'FAIL  %-10s (exit %s) %s\n' "$name" "$rc" "$(printf '%s' "$out" | tail -n 1)"
    fail=1
  fi
}
check node      node --version
check npm       npm --version
check git       git --version
check python3   python3 --version
check uv        uv --version
check doorstop  doorstop --version
check semgrep   semgrep --version
check gitleaks  gitleaks version
check trivy     trivy --version
check jscpd     jscpd --version
check chromium  sh -c 'ls -d /ms-playwright/chromium-* >/dev/null && echo installed'
check webkit    sh -c 'ls -d /ms-playwright/webkit-* >/dev/null && echo installed'
check firefox   sh -c 'ls -d /ms-playwright/firefox-* >/dev/null && echo installed'
exit "$fail"
