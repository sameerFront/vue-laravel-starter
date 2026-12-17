# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- The shadcn-vue CLI is no longer installed; the state variants it provided live in `frontend/src/assets/shadcn-variants.css`. Run `npx shadcn-vue@latest add` to add components.

### Security
- Updated Laravel, Symfony, Guzzle and the npm dependencies; `composer audit` and `npm audit` report no known vulnerabilities.

## [1.0.1] - 2026-12-17

### Fixed
- Selects and menus follow the locale direction; in Arabic they were laid out left-to-right (#86).
- The Vite dev server compiles the pages at startup, so the first visit to each page in Docker no longer shows a blank screen for several seconds (#86).

## [1.0.0] - 2026-12-08

First release: a Laravel 13 + Vue 3 starter kit with Arabic (RTL) and English (LTR) support.

### Added

#### Foundation
- Docker Compose stack on one origin (`localhost:8080`): PHP-FPM, nginx, Vite, MySQL, Redis, Mailpit, a queue worker and a scheduler (#6, #7, #8).
- GitHub Actions CI with backend, frontend and gitleaks secret-scan jobs (#9).
- Tooling: Pint, Larastan, Pest, oxlint, ESLint, Prettier, vue-tsc and Vitest.
- RTL guard: lint fails on physical-direction Tailwind classes (#7).

#### Auth and access
- Sanctum SPA cookie auth: register, login, logout and current user (#18).
- Password reset and email verification, with pages in the SPA (#31, #48).
- Auth emails are queued and sent in the request's language (#56, #62).
- Admin, Manager and User roles with enum-driven permissions (#20, #23).
- Auth store, route guards and error pages (#36).

#### Internationalisation and UI
- Accept-Language negotiation with Arabic API and validation messages (#16).
- Instant Arabic/English switching that flips `dir`, plus typed messages and `Intl` date/number formatting (#21).
- RTL-safe shadcn-vue kit with a light, dark or system theme (#19).
- Accessible form fields and password input (#43).
- Dashboard and auth layouts with permission-aware navigation (#33, #44).
- Typed API client with CSRF handling and error normalisation (#17).

#### Features
- **Dashboard:** cached stats endpoint, stat cards, and signups and roles charts (#46, #59).
- **Users:**
  - Paginated API with search, filters and sorting (#34).
  - Create, update and soft-delete with role rules (#45).
  - A URL-synced table with create, edit and delete dialogs (#60, #67).
- **Profile:** name, email, avatar and password, as endpoints and a page (#32, #57).
- **Activity log:** auth events and user changes, as an API and a filterable page (#35, #61).
- **Demo mode:** deterministic demo data, a `demo:reset` command and a nightly schedule (#58).

#### Docs and quality
- Architecture overview with a request-flow diagram and the main decisions (#66).
- Automated axe accessibility checks on every page, plus RTL fixes (#68).

### Fixed
- Users header said "No users yet" when a search matched nothing; it now counts matches (#71).
- The backend test suite failed inside Docker because the stack's `APP_DEMO=true` leaked into tests (#74).

[Unreleased]: https://github.com/sameerFront/vue-laravel-starter/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/sameerFront/vue-laravel-starter/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/sameerFront/vue-laravel-starter/releases/tag/v1.0.0
