<?php

/**
 * Flattens a nested translation array into dot-notation keys.
 *
 * @param  array<string, mixed>  $lines
 * @return array<string, string>
 */
function flattenTranslations(array $lines, string $prefix = ''): array
{
    $flat = [];

    foreach ($lines as $key => $value) {
        if (is_array($value)) {
            $flat += flattenTranslations($value, $prefix.$key.'.');
        } else {
            $flat[$prefix.$key] = (string) $value;
        }
    }

    return $flat;
}

/**
 * @return array<string, string>
 */
function translationFile(string $locale, string $group): array
{
    /** @var array<string, mixed> $lines */
    $lines = require lang_path("{$locale}/{$group}.php");

    return flattenTranslations($lines);
}

/**
 * @return list<string>
 */
function placeholders(string $line): array
{
    preg_match_all('/:([a-z_]+)/i', $line, $matches);

    $found = array_values(array_unique($matches[1]));
    sort($found);

    return $found;
}

it('defines every English key in Arabic', function (string $group) {
    $missing = array_diff_key(translationFile('en', $group), translationFile('ar', $group));

    expect(array_keys($missing))->toBe([]);
})->with(['validation', 'auth', 'passwords', 'pagination']);

it('keeps the same placeholders in Arabic', function (string $group) {
    $arabic = translationFile('ar', $group);

    foreach (translationFile('en', $group) as $key => $english) {
        expect(placeholders($arabic[$key]))->toBe(placeholders($english), "{$group}.{$key}");
    }
})->with(['validation', 'auth', 'passwords', 'pagination']);

it('names the common attributes in Arabic', function () {
    expect(trans('validation.attributes', [], 'ar'))->toHaveKeys([
        'name', 'email', 'password', 'password_confirmation',
        'current_password', 'role', 'avatar', 'token',
    ]);
});
