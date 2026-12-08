# 1단계: 의존성 설치 (npm은 이 단계에서만 사용)
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# 2단계: 실행 이미지. 베이스 이미지에 번들된 npm/npx/corepack/yarn을 지운다
# (npm 내부의 cross-spawn·tar 취약점 CVE-2026-137199, CVE-2026-59873 제거. 서버는 실행 시 npm을 쓰지 않음)
FROM node:20-alpine
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx \
      /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-* /root/.npm
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
ENV PORT=8000 HOST=0.0.0.0 NODE_ENV=production
EXPOSE 8000
USER node
CMD ["node", "src/server.js"]
