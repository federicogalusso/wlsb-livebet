# Build stage
FROM node:18-alpine AS builder

ENV TZ=America/Montevideo

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./

RUN npm ci

COPY . .

RUN npm run build

# Production stage
FROM node:18-alpine

ENV TZ=America/Montevideo

WORKDIR /app

COPY package*.json ./

RUN npm ci --only=production

COPY --from=builder /app/dist ./dist

CMD ["node", "dist/server.js"]
