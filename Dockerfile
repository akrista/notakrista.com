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
    && strip /usr/local/bin/notakrista-rust \
    && mkdir -p /staging/storage/app /staging/storage/framework /staging/storage/logs

FROM gcr.io/distroless/cc-debian12 AS runtime

LABEL maintainer="Jorge Thomas <info@notakrista.com>"
LABEL org.opencontainers.image.title="notakrista"
LABEL org.opencontainers.image.description="Laravel for Rust distroless single-binary container for www.notakrista.com."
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
    CONTAINER_MODE=app \
    AUTO_MIGRATE=true

WORKDIR /app

COPY --from=builder /usr/local/bin/notakrista-rust /usr/local/bin/notakrista-rust
COPY --from=assets --chown=${USER_ID}:${GROUP_ID} /app/public ./public
COPY --chown=${USER_ID}:${GROUP_ID} resources/views ./resources/views
COPY --chown=${USER_ID}:${GROUP_ID} lang ./lang
COPY --from=builder --chown=${USER_ID}:${GROUP_ID} /staging/storage ./storage

USER ${USER_ID}:${GROUP_ID}

EXPOSE 8000

ENTRYPOINT ["/usr/local/bin/notakrista-rust"]

HEALTHCHECK --start-period=10s --interval=30s --timeout=5s --retries=3 \
    CMD ["/usr/local/bin/notakrista-rust", "--probe-http"]
