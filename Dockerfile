# syntax=docker/dockerfile:1.7

FROM oven/bun:1-debian AS assets
WORKDIR /app

COPY package.json bun.lock tsconfig.json vite.config.ts ./
RUN bun install --frozen-lockfile

COPY public ./public
COPY resources ./resources
RUN bun run build

FROM rust:1-bookworm AS builder
WORKDIR /app

COPY Cargo.toml Cargo.lock build.rs ./
COPY .cargo ./.cargo
COPY database ./database
COPY src ./src

RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    --mount=type=cache,target=/usr/local/cargo/build \
    --mount=type=cache,target=/tmp/cargo-target \
    CARGO_TARGET_DIR=/tmp/cargo-target cargo build --release --locked \
    && cp /tmp/cargo-target/release/notakrista-rust /usr/local/bin/notakrista-rust \
    && strip /usr/local/bin/notakrista-rust

FROM debian:bookworm-slim AS runtime

LABEL maintainer="Jorge Thomas <info@notakrista.com>"
LABEL org.opencontainers.image.title="notakrista"
LABEL org.opencontainers.image.description="Laravel for Rust single-binary container for www.notakrista.com."
LABEL org.opencontainers.image.source="https://github.com/akrista/notakrista.com"
LABEL org.opencontainers.image.licenses="MIT"

ARG USER_ID=1000
ARG GROUP_ID=1000
ARG TZ=UTC

ENV TZ=${TZ} \
    LANG=C.UTF-8 \
    APP_ENV=production \
    APP_DEBUG=false \
    APP_BASE_PATH=/app \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000 \
    CONTAINER_MODE=app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl tzdata \
    && ln -snf "/usr/share/zoneinfo/${TZ}" /etc/localtime \
    && echo "${TZ}" > /etc/timezone \
    && groupadd -g "${GROUP_ID}" laravel \
    && useradd -m -u "${USER_ID}" -g "${GROUP_ID}" -s /bin/sh laravel \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /usr/local/bin/notakrista-rust /usr/local/bin/notakrista-rust
COPY --from=assets --chown=${USER_ID}:${GROUP_ID} /app/public ./public
COPY --chown=${USER_ID}:${GROUP_ID} resources/views ./resources/views
COPY --chown=${USER_ID}:${GROUP_ID} lang ./lang

RUN mkdir -p storage/app storage/framework storage/logs \
    && chown -R "${USER_ID}:${GROUP_ID}" /app \
    && printf '#!/bin/sh\nset -eu\ncase "${CONTAINER_MODE:-app}" in\n  queue)\n    exec /usr/local/bin/notakrista-rust queue:work\n    ;;\n  scheduler)\n    exec /usr/local/bin/notakrista-rust schedule:work\n    ;;\n  *)\n    /usr/local/bin/notakrista-rust migrate --force\n    exec /usr/local/bin/notakrista-rust\n    ;;\nesac\n' > /usr/local/bin/start-container \
    && chmod +x /usr/local/bin/start-container

USER laravel

EXPOSE 8000

ENTRYPOINT ["/usr/local/bin/start-container"]

HEALTHCHECK --start-period=10s --interval=30s --timeout=5s --retries=3 \
    CMD curl --fail --max-time 5 http://localhost:8000/up || exit 1
