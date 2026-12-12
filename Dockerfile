FROM node:24-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4174 \
    DATA_DIR=/data \
    PUBLIC_URL=https://tenpast.shop

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist/client ./dist/client
COPY --from=builder /app/server ./server
COPY --from=builder /app/worker ./worker
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/src/data ./src/data

RUN mkdir -p /data && chown -R node:node /app /data
USER node

EXPOSE 4174
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4174/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/production.mjs"]
