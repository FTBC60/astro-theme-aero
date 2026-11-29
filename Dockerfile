FROM node:24.22.1-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund && npm cache clean --force
COPY tools/deploy.mjs tools/export.mjs ./tools/
COPY tools/lib ./tools/lib
RUN mkdir -p /theme /data && command -v flock

ENV PUBLISHER_DATA_DIR=/data \
    THEME_DIR=/theme \
    CI=true \
    WRANGLER_SEND_METRICS=false
ENTRYPOINT ["node", "tools/deploy.mjs"]
