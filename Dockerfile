FROM node:24-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@10.33.2 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=art-admin-pnpm,target=/pnpm/store \
    pnpm install --store-dir=/pnpm/store --frozen-lockfile --ignore-scripts
COPY . .
# Vite embeds these public values in the browser bundle.
ENV VITE_VERSION=3.0.2 VITE_BASE_URL=/ VITE_API_URL=/ VITE_ACCESS_MODE=frontend \
    VITE_OPEN_ROUTE_INFO=false VITE_WITH_CREDENTIALS=false VITE_LOCK_ENCRYPT_KEY=yzcode-ui-lock
RUN pnpm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
