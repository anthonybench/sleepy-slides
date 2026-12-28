# The build output is plain JS, so build once on the build machine's platform and copy it into
# each target architecture's runtime image (no native modules).
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
LABEL org.opencontainers.image.title="Sleepy Slides" \
      org.opencontainers.image.description="Self-hosted slideshow player for workouts, stretches, speeches and how-tos" \
      org.opencontainers.image.source="https://github.com/anthonybench/sleepy-slides" \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data PORT=7171 HOST=0.0.0.0
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/seed ./seed
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 7171
USER node
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- "http://127.0.0.1:$PORT/api/health" >/dev/null || exit 1
CMD ["node", "dist/server/server/index.js"]
