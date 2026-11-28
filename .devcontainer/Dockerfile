# 개발 컨테이너 이미지 — Lobo77 계산기 웹
# 같은 이미지를 로컬 개발과 CI 필수 검사(SWR-016)에 쓴다.
# 기준 플랫폼: linux/amd64 (Lightsail 서버와 같은 x86_64)
# 추적: SWR-016, SWR-018, SWR-051, SWR-059 / ADR-0001, ADR-0004
#
# 버전은 모두 고정한다. 올릴 때는 CR이나 의존성 갱신 PR로 한다.

# Node.js, Chromium·Firefox·WebKit(Safari 엔진)과 그 실행 라이브러리가 들어 있다.
FROM mcr.microsoft.com/playwright:v1.65.1-noble

ARG GITLEAKS_VERSION=8.21.2
ARG TRIVY_VERSION=0.76.1
ARG UV_VERSION=0.5.11
ARG DOORSTOP_VERSION=3.2
ARG SEMGREP_VERSION=1.101.0
ARG JSCPD_VERSION=4.0.5

ENV DEBIAN_FRONTEND=noninteractive \
    UV_TOOL_BIN_DIR=/usr/local/bin \
    UV_TOOL_DIR=/opt/uv-tools \
    UV_PYTHON_INSTALL_DIR=/opt/uv-python

# 기본 도구: git(커밋 추적 ID 검사), Python(Doorstop, Semgrep 실행용), 압축 해제
RUN apt-get update \
 && apt-get install -y --no-install-recommends git python3 python3-venv python3-yaml ca-certificates curl tar \
 && rm -rf /var/lib/apt/lists/*

# uv: Python 도구 설치 관리자
COPY --from=ghcr.io/astral-sh/uv:0.5.11 /uv /uvx /usr/local/bin/

# 요구사항 추적(Doorstop, DEC-0014)과 정적 보안 분석(Semgrep)
RUN uv tool install "doorstop==${DOORSTOP_VERSION}" \
 && uv tool install "semgrep==${SEMGREP_VERSION}" --with "setuptools<70"

# 비밀값 스캔(gitleaks)과 의존성·이미지 취약점 검사(Trivy): 공식 릴리스 바이너리, 체크섬 검증
# Trivy 0.58.x 릴리스는 GitHub에서 내려가 있어(2026-11-28 확인) 0.76.1을 쓴다.
RUN set -e; cd /tmp \
 && GL="gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" \
 && curl -fsSLO "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/${GL}" \
 && curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_checksums.txt" | grep " ${GL}$" | sha256sum -c - \
 && tar -xzf "${GL}" -C /usr/local/bin gitleaks \
 && TV="trivy_${TRIVY_VERSION}_Linux-64bit.tar.gz" \
 && curl -fsSLO "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/${TV}" \
 && curl -fsSL "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_checksums.txt" | grep " ${TV}$" | sha256sum -c - \
 && tar -xzf "${TV}" -C /usr/local/bin trivy \
 && rm -f /tmp/*.tar.gz

# 중복 코드 검사(jscpd). 그 밖의 JS 도구(TypeScript, Vite, Vitest, ESLint, Prettier, Playwright)는
# 제품 package.json에 버전을 고정해 두고 npm ci로 설치한다.
RUN npm install -g "jscpd@${JSCPD_VERSION}"

# 환경 확인 스크립트
COPY verify-env.sh /usr/local/bin/verify-env
RUN chmod +x /usr/local/bin/verify-env

# 일반 사용자 pwuser로 실행한다(루트로 개발하지 않음).
# 마운트한 작업 폴더에 쓸 수 있게 UID/GID를 WSL 기본 사용자(1000)에 맞춘다.
# 기본 이미지의 ubuntu 사용자(1000)는 쓰지 않으므로 지운다.
ARG DEV_UID=1000
ARG DEV_GID=1000
USER root
RUN userdel -r ubuntu 2>/dev/null || true \
 && groupmod -g "${DEV_GID}" pwuser \
 && usermod -u "${DEV_UID}" -g "${DEV_GID}" pwuser \
 && chown -R pwuser:pwuser /home/pwuser
USER pwuser
WORKDIR /workspace
