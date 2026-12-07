# Vue + Laravel Starter Kit

[![CI](https://github.com/sameerFront/vue-laravel-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/sameerFront/vue-laravel-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A production-ready Laravel 13 + Vue 3 (TypeScript) starter kit with first-class Arabic (RTL) and English (LTR) support: auth, roles, an admin dashboard, user management and an audit log, running with one Docker command.

<!--
  Screenshots go in docs/screenshots/ and replace this comment:
  ![Dashboard in English, light mode](docs/screenshots/dashboard-en-light.png)
  | English · light | Arabic · dark |
  |---|---|
  | ![](docs/screenshots/users-en-light.png) | ![](docs/screenshots/users-ar-dark.png) |
  | ![](docs/screenshots/dashboard-en-dark.png) | ![](docs/screenshots/dashboard-ar-light.png) |
  GIF: docs/screenshots/locale-switch.gif (switching EN ↔ AR flips the whole layout)
-->

**Try it locally in one command** (see [Getting Started](#getting-started)), then sign in as `admin@example.com` / `password`.

## Features

- **Auth (Sanctum SPA cookies):** sign up, sign in, sign out, forgot/reset password and email verification. Auth emails are queued and sent in the user's language.
- **Roles and permissions:** Admin, Manager and User via `spatie/laravel-permission`, enforced by policies on the API and mirrored in the router and UI.
- **Arabic and English:** instant switching that flips the whole layout (`dir="rtl"`), Arabic API and validation messages, and locale-aware dates and numbers (Arabic-Indic digits).
- **RTL done right:** Tailwind logical properties only, enforced by a lint step that rejects classes such as `ml-4` or `left-0`.
- **Dark mode:** light, dark or follow the system.
- **Dashboard:** stat cards and a 30-day signups chart (ApexCharts, lazy loaded, mirrored in RTL).
- **User management:**
  - Server-side search, filters, sorting and pagination, all synced to the URL.
  - Create, edit and delete with role rules: a Manager can't create Admins or delete anyone, and the last Admin can't be removed.
- **Profile:** name, email (re-verification on change), avatar upload and password change.
- **Activity log:** sign-ins and profile changes with who, what, when and the IP address, filterable by type.
- **Demo mode:** 50 seeded users and two months of activity, reset every night by the scheduler.
- **Accessible:** skip link, labelled controls, focus management and automated axe checks on every page.

## Tech Stack

Laravel 13 · PHP 8.4 · Sanctum · Pest · Vue 3.5 · TypeScript · Vite · Pinia · Vue Router · vue-i18n · Tailwind CSS v4 · shadcn-vue · Vitest · MySQL 8.4 · Redis · Docker Compose · GitHub Actions

## Architecture

```mermaid
flowchart LR
    browser["Browser (Vue 3 SPA)"] --> nginx["nginx :8080"]
    nginx -->|"/api, /sanctum, /storage"| app["Laravel (PHP-FPM)"]
    nginx -->|"everything else"| node["Vite dev server"]
    app --> mysql[("MySQL")]
    app --> redis[("Redis: sessions, cache, queue")]
    queue["queue worker"] --> redis
    queue -->|"SMTP"| mailpit["Mailpit :8025"]
```

Key decisions:

- **Sanctum cookies, not JWT.** The token never reaches JavaScript, so an XSS bug can't steal it.
- **One origin through nginx**, so cookie auth works with no CORS setup.
- **Actions for business logic.** Controllers stay thin, and each use case is one tested class.
- **Policies before validation.** A forbidden request gets a 403 before its payload is checked.

[docs/architecture.md](docs/architecture.md) explains each decision and its trade-off.

## Getting Started

Requirements: Docker with Compose v2. Nothing else needs to be installed on the host.

```bash
git clone https://github.com/sameerFront/vue-laravel-starter.git
cd vue-laravel-starter
docker compose up -d --build
docker compose exec app php artisan migrate --seed
```

The first boot installs Composer and npm dependencies and creates `backend/.env` with a fresh `APP_KEY`. It takes about a minute.

| URL | What |
|---|---|
| http://localhost:8080 | The app (Vite dev server with hot reload) |
| http://localhost:8080/api/health | API health check (database + Redis) |
| http://localhost:8025 | Mailpit (catches all outgoing email) |
| `localhost:3307` | MySQL (`laravel` / `secret`) |

Demo accounts (password `password`):

| Email | Role | Can |
|---|---|---|
| admin@example.com | Admin | Everything, including deleting users |
| manager@example.com | Manager | View, create and edit users (not Admins); view activity |
| user@example.com | User | Dashboard and own profile |

The local stack runs in **demo mode** (`APP_DEMO=true`, see `docker-compose.yml`):
- Seeding also adds about 50 users and two months of activity.
- The `scheduler` service runs `php artisan demo:reset` every night at 03:00.

To keep your own data, start the stack with `APP_DEMO=false`.

To change host ports or database credentials, copy `.env.example` to `.env` in the project root before the first `up`.

`vendor/` and `node_modules/` live in Docker volumes for speed. If your IDE needs them for autocompletion, also run `composer install` in `backend/` and `npm ci` in `frontend/` on the host.

### Using it as a template

1. Click **Use this template** on GitHub, or clone the repo and delete `.git`.
2. Rename the app in `backend/.env.example` (`APP_NAME`) and `frontend/index.html` (`<title>`).
3. Add each feature in its own files:
   - one route file in `backend/routes/api/`;
   - one route module in `frontend/src/router/modules/`;
   - one locale module per language in `frontend/src/locales/{en,ar}/`.

## Running Tests

```bash
# Backend: Pint, Larastan, Pest
docker compose exec app composer check

# Frontend: oxlint, ESLint, RTL guard, Prettier, vue-tsc, Vitest with coverage
docker compose exec node npm run lint
docker compose exec node npm run type-check
docker compose exec node npm run test:coverage
```

The backend has 274 Pest tests. The frontend has about 470 Vitest tests, with about 98% line coverage.

CI runs the same checks on every push and pull request, plus a gitleaks secret scan.

### RTL guard

`npm run lint` fails if a physical-direction Tailwind class (`ml-4`, `pr-2`, `left-0`, `text-right`, `border-l` ...) appears in the frontend. Use logical utilities (`ms-4`, `pe-2`, `start-0`, `text-start`, `border-s`) so layouts flip correctly in Arabic.

## Roadmap

- [x] Foundation: Docker, skeletons, linting, tests, CI
- [x] Auth API (Sanctum SPA), roles and permissions, Arabic API messages
- [x] RTL/LTR switching, dark mode, UI kit, typed API client
- [x] Auth pages and dashboard layout
- [x] Dashboard, user management, profile, activity log, demo data
- [x] Accessibility and RTL hardening, architecture docs
- [x] v1.0.0
- [ ] Production Docker image and a hosted demo
- [ ] Two-factor authentication
- [ ] Extract the RTL-aware UI components into their own package

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## License

[MIT](LICENSE)
