# Stage 1: Build React + Vite frontend
FROM node:22-bookworm-slim AS client-builder
WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

# Stage 2: Production Node.js LTS server serving API & built UI
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/app/data/arivukadai.sqlite

# Install server production dependencies only
COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server

# Copy server application source code
COPY server/ ./server/

# Copy built frontend assets from builder stage
COPY --from=client-builder /app/client/dist ./client/dist

# Create writable persistent data directory for SQLite and set non-root ownership
RUN mkdir -p /app/data && chown -R node:node /app

# Switch to non-root user
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/src/server.js"]
