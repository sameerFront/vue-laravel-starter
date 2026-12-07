<?php

namespace App\Actions\Profile;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class UpdatePassword
{
    private const GUARD = 'web';

    /**
     * Change the password and sign out every other session of the user.
     *
     * Sanctum's AuthenticateSession middleware stores a hash of the password in
     * each session ("password_hash_web") and logs out sessions whose hash no
     * longer matches. Changing the password therefore invalidates all other
     * sessions; we only re-sync the hash of the current session so it stays
     * signed in. Rotating the remember token kills "remember me" cookies too.
     */
    public function handle(User $user, string $password): User
    {
        $user->password = $password;
        $user->setRememberToken(Str::random(60));
        $user->save();

        $this->keepCurrentSessionAlive($user);

        return $user;
    }

    private function keepCurrentSessionAlive(User $user): void
    {
        $guard = Auth::guard(self::GUARD);

        if (! $user->is($guard->user())) {
            return;
        }

        $session = $guard->getSession();

        // New session id after a credential change, guarding against fixation.
        $session->migrate(true);
        $session->put(
            'password_hash_'.self::GUARD,
            $guard->hashPasswordForCookie($user->getAuthPassword()),
        );
    }
}
