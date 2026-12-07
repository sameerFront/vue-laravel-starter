<?php

namespace App\Listeners;

use App\Enums\AuthActivityEvent;
use App\Services\Activity\AuthActivityLogger;
use Illuminate\Auth\Events\Login;

/**
 * Records every successful sign-in. Note: Auth::login() right after registration
 * fires Login too, so a new account's first entry is a "login" — intended.
 */
class LogSuccessfulLogin
{
    public function __construct(private readonly AuthActivityLogger $logger) {}

    public function handle(Login $event): void
    {
        $this->logger->log(AuthActivityEvent::Login, $event->user);
    }
}
