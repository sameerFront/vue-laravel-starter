# syntax=docker/dockerfile:1
FROM php:8.6-fpm-bookworm

ARG UID=1000
ARG GID=1000
ARG INSTALL_XDEBUG=false

# install-php-extensions handles build deps and cleans up after itself.
COPY --from=mlocati/php-extension-installer:2 /usr/bin/install-php-extensions /usr/local/bin/
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip \
    && rm -rf /var/lib/apt/lists/* \
    && install-php-extensions bcmath exif gd intl opcache pcntl pdo_mysql redis zip \
    && if [ "$INSTALL_XDEBUG" = "true" ]; then install-php-extensions xdebug; fi

COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-app.ini
COPY docker/php/entrypoint.sh /usr/local/bin/app-entrypoint

# Run as www-data mapped to the host user so generated files stay editable.
# Volume mount points are pre-created so new named volumes inherit www-data ownership.
RUN groupmod -o -g "${GID}" www-data \
    && usermod -o -u "${UID}" -g "${GID}" www-data \
    && chmod +x /usr/local/bin/app-entrypoint \
    && mkdir -p /var/www/backend/vendor /var/www/.composer \
    && chown -R www-data:www-data /var/www

WORKDIR /var/www/backend
USER www-data

ENTRYPOINT ["app-entrypoint"]
CMD ["php-fpm"]
