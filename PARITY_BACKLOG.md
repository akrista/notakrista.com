# Parity Backlog (Retired PHP Laravel 13 vs Live Laravel for Rust 0.2)

This file tracks features from the retired PHP Laravel 13 codebase that remain intentionally deferred in the live Rust production application (`www.notakrista.com`, `master`), along with the active Rust replacements.

## Deferred Operational Dashboards and API Docs

| PHP Package / Route | Status | Current Rust Coverage | Revisit Trigger |
| --- | --- | --- | --- |
| `laravel/horizon` (`/horizon`) | Deferred | Background jobs run in the `notakrista-queue` container (`CONTAINER_MODE=queue`, `laravel queue:work --sleep=3 --tries=3 --timeout=90`), scheduled tasks including hourly `stats:sync` run in `notakrista-scheduler` (`CONTAINER_MODE=scheduler`, `laravel schedule:work`), and live `jobs` / `failed_jobs` counters surface on `/admin`. The `view_horizon` permission is seeded in `permissions`. | Adopt a dedicated `laravel-rust` queue dashboard crate once published if per-job retry UI is needed. |
| `laravel/pulse` (`/pulse`) | Covered via `spatie-laravel-health` | Public liveness probes run on `GET /up`, and `spatie-laravel-health 0.1.5` (`/admin/health`, `/admin/health.json`) monitors PostgreSQL connectivity, DB size, disk usage, schedule heartbeats, queue heartbeats, debug mode, and environment every minute. `laravel-rust` also supports `features = ["opentelemetry"]` for external OTLP export. | Enable `features = ["opentelemetry"]` if host-level Tempo/Prometheus trace spans are needed alongside `/admin/health`. |
| `dedoc/scramble` (`/docs/api`) | Deferred | The application exposes internal JSON endpoints (`GET /api/user`, `GET /api/version`, `GET /api/todoticket/calculate`, and `/.well-known/passkey-endpoints`) alongside Inertia web routes. | Add OpenAPI generation (`utoipa` or a `laravel-rust` OpenAPI crate) if external third-party JSON API endpoints are introduced. |

## Deferred Filament Convenience Extras

1. **Generic CSV Upload Modals (`Filament\Actions\ImportAction`)**
   - Domain-specific importers, sync pipelines, and CSV exports are already ported: Alecaframe Warframe JSON/base64 import (`POST /admin/warframe/import`), WFCD catalog sync (`POST /admin/warframe/sync-catalog`), Scryfall MTG sync (`POST /admin/mtg-cards/sync`), YGOProDeck sync (`POST /admin/yugioh-cards/sync`), and filtered CSV exports on `GET /admin/transactions/export.csv` and `GET /admin/items/export.csv`.
   - Generic arbitrary-column CSV upload modals remain deferred unless bulk spreadsheet import is needed.

2. **Filament Email OTP Second Factor (`EmailAuthentication`)**
   - Both `/settings/security` and `/admin/profile` support RFC 6238 TOTP authenticator apps (`otpauth://` QR SVG + 8 single-use recovery codes), and `/settings/security` + `/login` + `/user/confirm-password` support WebAuthn passkeys (`laravel-passkey 0.2`).
   - Email-delivered 6-digit login codes for `/admin/login` are omitted while TOTP and WebAuthn cover multi-factor and passwordless authentication.

## Completed Parity Milestones

- Public pages (`/`, `/foundry`, `/skills`, `/stats`, `/todoticket`, `/donations`, `/character`, `/inventory`) and bilingual EN/ES `language_lines` translations.
- Starter-kit user area (`/login`, `/register`, `/forgot-password`, `/reset-password/{token}`, `/email/verify`, `/two-factor-challenge`, `/user/confirm-password`, `/team/{current_team}/dashboard`, `/invitations/{invitation}/accept`, `/settings/{profile,security,appearance,teams}`), with `spatie-laravel-honeypot 0.1.2` spam protection on `/register` and `/forgot-password`.
- WebAuthn passkeys (`laravel-passkey 0.2`) on `/login`, `/user/confirm-password`, `/settings/security`, and `/.well-known/passkey-endpoints`.
- Spatie RBAC (`spatie-laravel-permission 0.1.3`), Spatie Health (`/admin/health`), Spatie CSP (`spatie-laravel-csp 0.1.1`) with per-request cryptographic script nonces, and RFC 4180 CSV exports for `/admin/transactions` and `/admin/items`.
- Native `lettre` SMTP mail delivery, multipart image uploads with magic-byte MIME validation (`/storage/*`), split-screen illustrated error pages (`401`/`403`/`404`/`419`/`429`/`500`/`503`), and `/admin/{tenant}/*` `301` redirects.
