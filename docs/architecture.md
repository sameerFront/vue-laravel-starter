# Architecture

This starter is a Laravel API and a Vue 3 single-page app, served from one origin and run with Docker Compose. This page explains how a request moves through the stack and why each main decision was made, including what it costs.

## Request flow

```mermaid
flowchart LR
    browser["Browser<br/>(Vue 3 SPA)"]

    subgraph docker["docker compose"]
        nginx["nginx<br/>localhost:8080"]
        node["node<br/>Vite dev server"]
        app["app<br/>PHP-FPM 8.4 (Laravel)"]
        queue["queue<br/>queue:work"]
        scheduler["scheduler<br/>schedule:work"]
        mysql[("MySQL 8.4")]
        redis[("Redis<br/>sessions · cache · queue")]
        mailpit["Mailpit<br/>SMTP + UI :8025"]
    end

    browser -->|"every request"| nginx
    nginx -->|"/api, /sanctum, /up, /storage<br/>(FastCGI)"| app
    nginx -->|"everything else<br/>(proxy + HMR websocket)"| node
    app --> mysql
    app --> redis
    queue --> redis
    queue --> mysql
    queue -->|"SMTP"| mailpit
    scheduler -->|"demo:reset daily"| mysql
```

1. **Everything goes through one nginx origin** (`http://localhost:8080`). `/api`, `/sanctum`, `/up` and `/storage` go to PHP-FPM; every other path goes to the Vite dev server, which serves the SPA and hot reload.
2. **The SPA bootstraps the session.** It calls `GET /sanctum/csrf-cookie` once (the `XSRF-TOKEN` cookie), then sends JSON requests with `withCredentials` and `X-XSRF-TOKEN`. A 419 (expired CSRF token) is retried once after a new cookie; a 401 clears the auth store and the router sends the user to `/login?redirect=…`.
3. **Laravel handles the request** in this order:
   - `statefulApi()` starts the session for SPA requests and `SetLocale` negotiates `Accept-Language` (`en`/`ar`).
   - Policies run as route middleware, so "may you do this at all?" is a 403 before validation runs.
   - Form Requests validate the payload; "is this payload allowed?" is a 422.
   - A single-purpose Action does the work and an API Resource shapes the JSON.
4. **Slow work leaves the request.** Verification and password-reset emails are queued notifications. The `queue` worker sends them to Mailpit, and the `scheduler` runs `demo:reset` every day at 03:00 when demo mode is on.

## Repository layout

| Path | What lives there |
|---|---|
| `backend/app/Actions/{Auth,Profile,Users}` | One class per use case (`CreateUser`, `UpdateAvatar`, …) |
| `backend/app/Http/{Controllers/Api,Requests,Resources,Middleware}` | Thin controllers, validation, JSON shape, locale/SPA middleware |
| `backend/app/Enums` | `Role`, `Permission`, `ActivityLogName`, `AuthActivityEvent` |
| `backend/app/Policies/UserPolicy.php` | Who may view, update or delete whom |
| `backend/routes/api/*.php` | One route file per feature, loaded by a glob in `routes/api.php` |
| `frontend/src/api` | The only HTTP entry point: axios instance, interceptors, typed clients |
| `frontend/src/router/modules`, `frontend/src/locales/{en,ar}` | One module per feature, so parallel work rarely touches the same file |
| `frontend/src/composables` | `useForm`, `useServerTable`, `useFormat`, `useRelativeTime`, … |
| `frontend/scripts/rtl-guard.ts` | Lint step that rejects physical-direction Tailwind classes |
| `docker/`, `docker-compose.yml` | nginx config, PHP image and entrypoint |

## Decisions

### Sanctum SPA cookies instead of JWT

**Why:**
- The SPA and the API share an origin, so Laravel's session cookie (`HttpOnly`, `SameSite=Lax`) plus CSRF protection is the simplest secure option.
- JavaScript never sees a token, so XSS can't steal one.
- Logout really ends the session on the server, and there's no refresh-token logic.

**Trade-off:**
- It only works for first-party clients on the same site.
- A mobile app or third-party integration would need Sanctum API tokens, which the package supports but this starter doesn't wire up.
- Requests from origins not listed in `SANCTUM_STATEFUL_DOMAINS` get no session. `EnsureStatefulRequest` turns that into a clear 400 instead of an obscure error.

### One origin through nginx

**Why:**
- With no CORS, there are no preflight requests and no cross-site cookie settings, and the CSRF cookie just works.
- Development matches production, where the built SPA and the API are also served behind one host.

**Trade-off:**
- Everything depends on nginx routing by path prefix: a frontend route can't start with `/api` or `/sanctum`.
- Running Vite outside Docker needs a proxy setup.

### Dependencies in Docker named volumes

**Why:**
- With `vendor/` and `node_modules` on a Windows or macOS bind mount, each request took 2–6 s; in named volumes they take about 0.1 s.
- The host doesn't need PHP, Composer or Node.

**Trade-off:**
- IDEs on the host don't see `vendor/` unless you also run `composer install` locally.
- A changed lock file needs `docker compose up --build`, or a re-install inside the container.

### RTL: logical properties, a lint guard and Intl

**Why:** Arabic is a first-class locale, not an afterthought. Three layers keep it that way:
1. **Logical Tailwind utilities.** Use `ms-`/`pe-`/`start-`/`text-start`/`border-s`. `<html dir>` follows the locale, so one class works both ways. Directional icons use `rtl:rotate-180`; icons whose meaning would invert when rotated (trend arrows, sign-in doors) use `rtl:-scale-x-100`.
2. **`npm run lint:rtl` fails the build** on `ml-`, `left-`, `text-right` and the like, including behind variants such as `data-[side=left]:`. Physical classes are only allowed behind an explicit `rtl:`/`ltr:` variant.
3. **Every number and date goes through `Intl`** (`useFormat`, `useRelativeTime`). Arabic is pinned to `ar-u-nu-arab`, because plain `ar` now gives Latin digits in CLDR 48. Charts reverse their time axis in RTL and put the y-axis on the right.

**Trade-off:**
- Third-party components have to be audited when they're added (shadcn-vue components were converted by hand).
- Strings that contain digits must be formatted rather than hard-coded.
- Libraries without RTL support (ApexCharts' x-axis) need workarounds.

### RBAC with enums

**Why:**
- `App\Enums\Role` and `App\Enums\Permission` are the single source of truth: the seeder, the policies and the tests all use the enums, never string literals. A typo is a compile-time error, not a silent permission hole.
- The API returns each user's permissions, so the SPA can hide what you can't do (`auth.can(...)`, route `meta.permission`). The server still enforces everything.
- Rules that depend on the target ("only an Admin may edit an Admin", "the last Admin can't be deleted or demoted") live in `UserPolicy` and the Form Requests.

**Trade-off:**
- Roles are fixed at build time. Adding a role means a code change and a migration of the seeded permissions, not a settings page.
- spatie/laravel-permission caches permissions, so seeders must clear that cache between steps.

### Actions for business logic

**Why:**
- Controllers stay thin and only translate HTTP into an Action call.
- Each Action (`CreateUser`, `UpdateProfile`, `DeleteAvatar`, …) is a small class with one `handle()` method. It can be reused from controllers, commands and seeders, and tested without HTTP.

**Trade-off:**
- There are more files than with fat controllers or models.
- Trivial endpoints (list, show) skip Actions and use query objects or Eloquent directly, so the pattern is a convention, not a rule enforced by tooling.

### Queued auth emails

**Why:**
- Sending mail inside the request made registration take 6–8 s. The notifications now implement `ShouldQueue` and dispatch after the database transaction commits, so registration answers in under a second.
- The locale negotiated for the request is stored on the notification, because the worker has no request to read it from.

**Trade-off:**
- Email depends on a running worker. If it's down, mail waits in Redis instead of failing loudly.
- Tests and CI use the `sync` queue, so a worker-only bug (like the missing locale) needs an explicit test that runs the queued job.

### Audit log with laravel-activitylog

**Why:**
- Profile changes (name, email, verification) are logged from an allow-list of attributes, so password hashes and tokens can never leak into the log.
- Logins, logouts and failed logins go to a separate `auth` log.

**Trade-off:**
- The log grows forever. A production app would add pruning (`activitylog:clean`) and possibly move it to its own database.

### Demo mode

**Why:**
- `APP_DEMO=true` (the default in Docker) seeds about 50 deterministic users with Arabic and English names and 60 days of activity, so the dashboard and tables look real right away.
- `demo:reset` restores that state daily. Deterministic data means a given user id is always the same person after a reset.

**Trade-off:**
- The reset wipes the database, so the command refuses to run unless demo mode is on, and asks for confirmation in production.
- Sessions aren't flushed on reset; a stale session simply resolves to the same seeded user.

## Testing and CI

| Layer | Tooling | Gate |
|---|---|---|
| Backend | Pest 4 (feature tests against SQLite in memory), Pint, Larastan level 5 | coverage ≥ 70 % |
| Frontend | Vitest 4 + jsdom + Vue Test Utils, oxlint + ESLint, Prettier, `vue-tsc`, RTL guard | coverage ≥ 70 % |
| Repo | gitleaks secret scan | no findings |

GitHub Actions runs all three jobs on every pull request and on `main`. Pull requests are merged only when every check is green.
