# Multi-stage Dockerfile for GocDanSinh (NestJS + public frontend)
# Uses --omit=optional to skip Windows-only msnodesqlv8 on Linux containers.

FROM node:20-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=optional

COPY tsconfig.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:20-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY public ./public
COPY data ./data
COPY db/postgres ./db/postgres

EXPOSE 3001
CMD ["node", "dist/main.js"]
