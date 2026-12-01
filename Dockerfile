# ==============================================================================
# Dockerfile — Backend API (Hono + Drizzle + Neon PostgreSQL) for Coolify
# ==============================================================================
FROM oven/bun:1-alpine AS base
WORKDIR /app

# Install curl for Coolify healthcheck
RUN apk add --no-cache curl

# Install dependencies first for Docker layer caching
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

# Copy backend & database source files
COPY tsconfig.json ./
COPY src/server ./src/server
COPY src/db ./src/db

# Runtime configuration
ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

# Healthcheck for Coolify container orchestration
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

USER bun
CMD ["bun", "run", "src/server/server.ts"]
