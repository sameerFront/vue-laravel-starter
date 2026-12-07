<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Negotiates the application locale from the request's Accept-Language header.
 */
class SetLocale
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        App::setLocale($this->resolveLocale($request));

        return $next($request);
    }

    private function resolveLocale(Request $request): string
    {
        /** @var string $fallback */
        $fallback = config('app.fallback_locale', 'en');

        /** @var list<string> $supported */
        $supported = config('app.supported_locales', [$fallback]);

        // getPreferredLanguage() returns the first candidate when nothing in the
        // header matches, so the fallback goes first. Regional variants such as
        // "ar-IQ" are matched against their base language ("ar").
        $candidates = array_values(array_unique([$fallback, ...$supported]));

        $locale = $request->getPreferredLanguage($candidates);

        return in_array($locale, $supported, true) ? $locale : $fallback;
    }
}
