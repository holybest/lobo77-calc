# 실행 이미지 — Lobo77 계산기 웹
# 기준 플랫폼: linux/amd64 (Lightsail: x86_64, vCPU 2, 메모리 2GB)
# 추적: SWR-014, SWR-015, SWR-033, SWR-034, SWR-051 / ADR-0001, ADR-0003
#
# 빌드: docker build -f docker/Dockerfile --platform linux/amd64 --build-arg APP_VERSION=vX.Y.Z -t lobo77-calc:vX.Y.Z .
# (빌드 단계는 v5에서 package.json이 생긴 뒤 동작한다.)

# 1단계: 정적 파일 빌드
FROM node:22.12.0-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2단계: 정적 파일 제공. 루트가 아닌 사용자로 8080에서 실행한다.
FROM nginxinc/nginx-unprivileged:1.27.3-alpine AS runtime
ARG APP_VERSION=v0.0.0
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/ /usr/share/nginx/html/
RUN printf '{"version":"%s"}\n' "${APP_VERSION}" > /usr/share/nginx/html/version.json
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/version.json || exit 1
