# LorcaHub production image: nginx (static frontend + reverse proxy) and the
# Node API in one container. nginx listens on 8080, the API on 127.0.0.1:3000.
#
#   docker build \
#     --build-arg VITE_API_URL=https://lorcahub.com \
#     --build-arg VITE_GOOGLE_MAPS_API_KEY=... \
#     -t lorcahub .
#
# Runtime env: see backend/.env.example (DATABASE_URL, REDIS_URL, JWT_SECRET, ...).
# Persistent data: mount a volume on /app/backend/uploads.

# ---------- frontend ----------
FROM node:20-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# VITE_* values are public: they are compiled into the JS bundle.
ARG VITE_API_URL
ARG VITE_GOOGLE_MAPS_API_KEY
ENV VITE_API_URL=$VITE_API_URL \
    VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY \
    VITE_ENV=production
RUN npm run build

# ---------- backend ----------
FROM node:20-bookworm-slim AS backend
WORKDIR /app/backend
# puppeteer is a dependency but nothing in src/ uses it: skip the Chrome download.
ENV PUPPETEER_SKIP_DOWNLOAD=true
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
RUN npm ci && npx prisma generate
COPY backend/tsconfig.json backend/tsconfig.build.json ./
COPY backend/src ./src
RUN npm run build && npm prune --omit=dev

# ---------- runtime ----------
FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends nginx openssl ca-certificates tini \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app/backend
# src/ stays in the image so the maintenance scripts (npm run import:all, ...) keep working.
COPY --from=backend --chown=node:node /app/backend/node_modules ./node_modules
COPY --from=backend --chown=node:node /app/backend/dist ./dist
COPY --from=backend --chown=node:node /app/backend/prisma ./prisma
COPY --from=backend --chown=node:node /app/backend/src ./src
COPY --chown=node:node backend/package.json backend/tsconfig.json ./
# Bundled banners live under uploads/, which is a volume at runtime: keep a copy
# outside of it and let the entrypoint sync them in.
COPY --chown=node:node backend/uploads/tournament-assets /app/uploads-seed/tournament-assets
COPY --from=frontend /app/frontend/dist /app/frontend/dist
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN chmod +x /usr/local/bin/entrypoint.sh \
    && mkdir -p /app/backend/uploads /app/backend/logs \
    && chown -R node:node /app/backend/uploads /app/backend/logs /app/backend

USER node
EXPOSE 8080
VOLUME ["/app/backend/uploads"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["tini", "--", "entrypoint.sh"]
