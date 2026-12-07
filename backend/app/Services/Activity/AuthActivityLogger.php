<?php

namespace App\Services\Activity;

use App\Enums\ActivityLogName;
use App\Enums\AuthActivityEvent;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Spatie\Activitylog\Support\ActivityLogger;

/**
 * Writes authentication events to the "auth" activity log.
 *
 * Shared by the Login / Logout / Failed listeners so they only decide *what*
 * happened; the request context (IP, user agent) is captured here.
 */
class AuthActivityLogger
{
    public function __construct(private readonly Request $request) {}

    /**
     * @param  array<string, mixed>  $properties  extra context merged over ip / user_agent
     */
    public function log(AuthActivityEvent $event, ?Authenticatable $causer = null, array $properties = []): void
    {
        $logger = app(ActivityLogger::class)
            ->useLog(ActivityLogName::Auth)
            ->event($event->value)
            ->withProperties([
                'ip' => $this->request->ip(),
                'user_agent' => Str::limit((string) $this->request->userAgent(), 255, ''),
                ...$properties,
            ]);

        // Never fall back to "whoever is logged in": a failed attempt has no causer.
        $causer instanceof Model
            ? $logger->causedBy($causer)
            : $logger->causedByAnonymous();

        $logger->log($event->value);
    }
}
