#!/bin/sh
# Prepares a fresh checkout so `docker compose up` works with no manual steps.
set -e

if [ ! -f vendor/autoload.php ]; then
    echo "[entrypoint] Installing composer dependencies..."
    composer install --no-interaction --prefer-dist
fi

if [ ! -f .env ]; then
    echo "[entrypoint] Creating .env from .env.example"
    cp .env.example .env
fi

if ! grep -q '^APP_KEY=base64:' .env; then
    php artisan key:generate --force
fi

[ -L public/storage ] || php artisan storage:link >/dev/null

exec "$@"
