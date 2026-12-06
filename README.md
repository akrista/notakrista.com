# www.notakrista.com

Personal workbench, application hub, and back-of-house administration portal for Jorge Thomas (`akrista`), built with **Laravel for Rust** (`laravel-rust 0.2`), **Inertia v3**, **React 19**, and **Tailwind CSS v4**.

## Architecture

- **Backend (`src/`)**: Rust 2024 edition (`1.99` MSRV) on `laravel-rust 0.2` (`database-postgres`, `redis`), `laravel-passkey 0.2` (WebAuthn), `spatie-laravel-permission 0.1.3` (142 RBAC permissions), `spatie-laravel-health 0.1.5` (`/admin/health`), `spatie-laravel-csp 0.1.1` (CSP nonces), `spatie-laravel-honeypot 0.1.2` (spam traps and encrypted timing tokens), `lettre` (SMTP), and `qrcode` (TOTP QR SVG).
- **Frontend (`resources/js/`, `resources/css/`)**: React 19 + TypeScript 5.9 + Inertia v3 + Tailwind CSS v4 bundled via Vite+ (`vp`), themed with the Gruvbox OKLCH "Working Bench" design system (`PRODUCT.md`, `DESIGN.md`).
- **Database & Cache (`database/`)**: PostgreSQL 18 (`notakrista_rust`) and Valkey (`redis://`).
- **Containers (`compose.example.yml`, `Dockerfile`)**: Distroless (`gcr.io/distroless/cc-debian12`, `cap_drop: [ALL]`, `read_only: true`) multi-mode image (`ghcr.io/akrista/notakrista:latest`) published by GitHub Actions after CI passes and running three services behind Pangolin/Traefik:
  - `notakrista-app`: HTTP server (`0.0.0.0:8000`, healthcheck `GET /up`)
  - `notakrista-scheduler`: Cron runner (`CONTAINER_MODE=scheduler`, `schedule:work`)
  - `notakrista-queue`: Background worker (`CONTAINER_MODE=queue`, `queue:work`)

## Key Surfaces

- **Public Workbench**: `/` (`Welcome`), `/foundry`, `/skills`, `/stats`, `/todoticket` (`POST /api/todoticket/calculate`), `/donations`, `/character`, and `/inventory` in English and Spanish (`en` / `es`).
- **User Area & Security**: `/login`, `/register` and `/forgot-password` (protected by `spatie-laravel-honeypot`), `/two-factor-challenge`, WebAuthn passkeys (`/.well-known/passkey-endpoints`), `/team/{current_team}/dashboard`, and `/settings/{profile,security,appearance,teams}`.
- **Admin Back-of-House (`/admin`)**: Ledger transactions (with filtered CSV export), budget categories, donation accounts, character equipment, inventory items (with CSV export), Warframe/MTG/Yu-Gi-Oh sync pipelines, health diagnostics (`/admin/health`), roles, permissions, and users.

## Local Development & Verification

Copy `.env.example` to `.env`, configure PostgreSQL and Valkey credentials, and install dependencies:

```bash
bun install
bun run dev
```

Run type checks, lint checks, production builds, and Rust integration tests:

```bash
bun run types:check
bun run check
bun run build
cargo test
```

## Deferred Parity Items

Intentional differences from the retired PHP Laravel 13 codebase are tracked in [PARITY_BACKLOG.md](PARITY_BACKLOG.md).

## License

Released under the [MIT License](LICENSE).
