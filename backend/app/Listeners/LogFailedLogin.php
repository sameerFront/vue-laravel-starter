<?php

namespace App\Listeners;

use App\Enums\AuthActivityEvent;
use App\Services\Activity\AuthActivityLogger;
use Illuminate\Auth\Events\Failed;

/**
 * Records failed sign-in attempts with the attempted email (never the password)
 * and no causer, since nobody is authenticated.
 */
class LogFailedLogin
{
    public function __construct(private readonly AuthActivityLogger $logger) {}

    public function handle(Failed $event): void
    {
        $this->logger->log(AuthActivityEvent::LoginFailed, properties: [
            'email' => $event->credentials['email'] ?? null,
        ]);
    }
}
