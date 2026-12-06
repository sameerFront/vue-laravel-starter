# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Repository bootstrap: license, editor config, issue/PR templates, Dependabot.
- Laravel 13 API skeleton with Sanctum, Pest, Pint, Larastan and `GET /api/health`.
- Vue 3 + TypeScript SPA skeleton with Tailwind, Vitest, oxlint/ESLint/Prettier and an RTL guard.
- Docker Compose stack (php-fpm, nginx, MySQL, Redis, Mailpit, Vite, queue worker) on a single origin.
- GitHub Actions CI: backend, frontend and secret scanning.
