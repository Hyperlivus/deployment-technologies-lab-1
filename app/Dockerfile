# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /build

COPY package*.json tsconfig.json ./
COPY scripts/ ./scripts/
COPY src/     ./src/

RUN npm ci && npm run build

# ── Stage 2: Production ───────────────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

# Production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Compiled app (JS + HTML templates copied by build script)
COPY --from=builder /build/dist ./dist

COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

RUN addgroup -S mywebapp && adduser -S -G mywebapp mywebapp
USER mywebapp

EXPOSE 5200
ENTRYPOINT ["./entrypoint.sh"]
