<?php

namespace App\Actions\Auth;

use Illuminate\Support\Facades\Password;

class SendPasswordResetLink
{
    /**
     * Sends a reset link if the email belongs to a user.
     *
     * The caller always gets the same answer, so the endpoint can't be used to
     * find out which emails have accounts.
     */
    public function handle(string $email): void
    {
        Password::broker()->sendResetLink(['email' => $email]);
    }
}
