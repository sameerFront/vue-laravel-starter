<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Contracts\Auth\CanResetPassword;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

/**
 * Builds links that open the SPA instead of the API.
 */
class FrontendUrl
{
    /**
     * @param  array<string, string>  $query
     */
    public static function to(string $path, array $query = []): string
    {
        $base = rtrim((string) Config::get('app.frontend_url'), '/');
        $url = $base.'/'.ltrim($path, '/');

        return $query === [] ? $url : $url.'?'.http_build_query($query);
    }

    /**
     * SPA page: /reset-password?token=...&email=...
     */
    public static function passwordReset(CanResetPassword $user, string $token): string
    {
        return self::to('reset-password', [
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ]);
    }

    /**
     * SPA page: /email/verify/{id}/{hash}?expires=...&signature=...
     *
     * The signature is relative (path + query), so the SPA can call
     * /api/email/verify/{id}/{hash} with the same query string and the API's
     * `signed:relative` middleware validates it, whatever host serves it.
     */
    public static function emailVerification(User $user): string
    {
        $signed = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes((int) Config::get('auth.verification.expire', 60)),
            ['id' => $user->getKey(), 'hash' => sha1($user->getEmailForVerification())],
            absolute: false,
        );

        // "/api/email/verify/1/abc?expires=...&signature=..." → "/email/verify/1/abc?..."
        return self::to(Str::after($signed, '/api/'));
    }
}
