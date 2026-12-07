<?php

namespace App\Notifications\Auth;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Laravel's verification email, sent by the queue worker so registration
 * doesn't wait on SMTP. The SPA link builder registered in AppServiceProvider
 * (VerifyEmail::createUrlUsing) is inherited and also runs in the worker.
 */
class QueuedVerifyEmail extends VerifyEmail implements ShouldQueue
{
    use Queueable;

    public function __construct()
    {
        // Only send once the user row (or email change) is committed.
        $this->afterCommit();
    }
}
