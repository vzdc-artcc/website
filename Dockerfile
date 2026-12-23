FROM node:24-alpine AS base
WORKDIR /app

# Only the prisma CLI (and dotenv, which prisma.config.ts imports), for "npx prisma migrate deploy" at startup.
# Everything else the server needs is already traced into .next/standalone. Installing with the full lockfile
# next to a trimmed package.json keeps the locked versions and drops the packages nothing here depends on.
FROM base AS prisma-cli
COPY package.json package-lock.json ./
RUN node -e 'const fs = require("fs"); const {dependencies: {prisma, dotenv}} = require("./package.json"); fs.writeFileSync("package.json", JSON.stringify({private: true, dependencies: {prisma, dotenv}}));' \
    && npm install --omit=dev --legacy-peer-deps --no-audit --no-fund \
    && npm cache clean --force

# Install and build in one stage, so node_modules is never copied between stages.
FROM base AS builder
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
# The version shown in the footer. It changes on every commit, so it is set after the install to keep that layer cached.
ARG APP_VERSION=""
RUN if [ -n "$APP_VERSION" ]; then npm version "$APP_VERSION" --no-git-tag-version --allow-same-version; fi
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

# Ordered from least to most often changed, so a deploy only pulls the layers of the app itself.
COPY --from=prisma-cli /app/node_modules ./node_modules
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/config/next-config-js/output
CMD ["node", "server.js"]
