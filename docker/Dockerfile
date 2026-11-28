# 실행 이미지 — Lobo77 계산기 웹
# 기준 플랫폼: linux/amd64 (Lightsail: x86_64, vCPU 2, 메모리 2GB)
# 추적: SWR-014, SWR-015, SWR-033, SWR-034, SWR-051 / ADR-0001, ADR-0003
#
# 빌드: docker build -f docker/Dockerfile --platform linux/amd64 --build-arg APP_VERSION=vX.Y.Z -t lobo77-calc:vX.Y.Z .

# 1단계: 정적 파일 빌드
FROM node:26.13.1-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG APP_VERSION=v0.0.0
RUN npm run build && printf '{"version":"%s"}\n' "${APP_VERSION}" > dist/version.json

# 2단계: 정적 파일 제공. 공식 Alpine 이미지의 nginx 패키지를 비루트(nginx 사용자)로 8080에서 실행한다.
# (nginx 공식 이미지는 보안 수정 반영이 늦어 Trivy 기준을 넘지 못해 바꿨다. 2026-11-28)
FROM alpine:3.24.2 AS runtime
RUN apk upgrade --no-cache && apk add --no-cache nginx \
 && rm -f /etc/nginx/http.d/default.conf
COPY docker/nginx-main.conf /etc/nginx/nginx.conf
COPY docker/nginx.conf /etc/nginx/http.d/lobo77.conf
COPY --from=build /src/dist/ /usr/share/nginx/html/
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/version.json || exit 1
CMD ["nginx", "-e", "/dev/stderr", "-g", "daemon off;"]
