#
# Identity Provider Dockerfile
# Multi-stage build so the container can be built from scratch
# without any local Node.js or dependencies installed.
#

# Build stage: install all dependencies and compile TypeScript
FROM node:18-alpine AS builder

ENV TZ=America/Montevideo

WORKDIR /app

# Copy package manifest and TS config
COPY package*.json ./
COPY tsconfig.json ./

# Install all dependencies (including devDependencies for TypeScript)
RUN npm ci

# Copy the rest of the source
COPY . .

# Build TypeScript -> dist/
RUN npm run build

# Production stage: only runtime dependencies + compiled JS
FROM node:18-alpine

ENV TZ=America/Montevideo

WORKDIR /app

# Copy package files and install production dependencies only
COPY package*.json ./
RUN npm ci --only=production

# Copy compiled application from builder
COPY --from=builder /app/dist ./dist

# Expose default app port (overridable via PORT env)
EXPOSE 3001

# Basic HTTP healthcheck hitting /health
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start server
CMD ["node", "dist/server.js"]
