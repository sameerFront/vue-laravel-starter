<?php

namespace App\Listeners;

use App\Enums\AuthActivityEvent;
use App\Services\Activity\AuthActivityLogger;
use Illuminate\Auth\Events\Logout;

class LogLogout
{
    public function __construct(private readonly AuthActivityLogger $logger) {}

    public function handle(Logout $event): void
    {
        $this->logger->log(AuthActivityEvent::Logout, $event->user);
    }
}
