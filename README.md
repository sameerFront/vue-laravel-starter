# Vue + Laravel Starter Kit

[![CI](https://github.com/sameerFront/vue-laravel-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/sameerFront/vue-laravel-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A production-ready Vue 3 (TypeScript) + Laravel starter kit with first-class Arabic (RTL) and English (LTR) support.

> 🚧 Work in progress. See the [roadmap](#roadmap).

<!-- TODO: screenshot / GIF (AR + EN, light + dark) -->

## Tech Stack
Laravel 13 · Sanctum · Vue 3 · TypeScript · Pinia · Tailwind CSS · shadcn-vue · vue-i18n · MySQL · Redis · Docker · GitHub Actions

## Getting Started

Requirements: Docker with Compose v2. Nothing else needs to be installed on the host.

```bash
git clone https://github.com/sameerFront/vue-laravel-starter.git
cd vue-laravel-starter
docker compose up -d --build
docker compose exec app php artisan migrate --seed
```

The first boot installs Composer and npm dependencies and creates `backend/.env` with a fresh `APP_KEY` (about a minute).

| URL | What |
|---|---|
| http://localhost:8080 | SPA (Vite dev server with HMR) |
| http://localhost:8080/api/health | API health check (database + Redis) |
| http://localhost:8025 | Mailpit (catches all outgoing email) |
| `localhost:3307` | MySQL (`laravel` / `secret`) |

Demo accounts (password `password`):

| Email | Role |
|---|---|
| admin@example.com | Admin (all permissions) |
| manager@example.com | Manager (no user deletion) |
| user@example.com | User (dashboard only) |

The local stack runs in **demo mode** (`APP_DEMO=true`, see `docker-compose.yml`): seeding also adds ~50 users and two months of activity, and the `scheduler` service runs `php artisan demo:reset` every night at 03:00 to wipe and reseed everything. Start the stack with `APP_DEMO=false` to keep your own data.

To change host ports or database credentials, copy `.env.example` to `.env` in the project root before the first `up`.

### How it's wired
nginx serves everything on one origin: `/api`, `/sanctum` and `/storage` go to Laravel (PHP-FPM), everything else goes to the Vite dev server. One origin means Sanctum's cookie-based SPA auth works without any CORS setup.

`vendor/` lives in a Docker volume for speed. If your IDE needs it for autocompletion, also run `composer install` in `backend/` on the host.

## Running Tests

```bash
# Backend: Pint, Larastan, Pest
docker compose exec app composer check

# Frontend: oxlint, ESLint, RTL guard, Prettier, vue-tsc, Vitest
docker compose exec node npm run lint
docker compose exec node npm run type-check
docker compose exec node npm run test:coverage
```

### RTL guard
`npm run lint` fails if a physical-direction Tailwind class (`ml-4`, `pr-2`, `left-0`, `text-right`, `border-l` ...) appears in the frontend. Use logical utilities (`ms-4`, `pe-2`, `start-0`, `text-start`, `border-s`) so layouts flip correctly in Arabic.

## Roadmap
- [x] Foundation: Docker, skeletons, linting, tests, CI
- [x] Auth API (Sanctum SPA), roles & permissions, Arabic API messages
- [x] RTL/LTR switching, dark mode, UI kit, typed API client
- [ ] Auth pages, dashboard layout
- [ ] Users management, profile, activity log
- [ ] v1.0.0

## License
[MIT](LICENSE)
