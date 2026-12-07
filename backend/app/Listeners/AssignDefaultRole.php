<?php

namespace App\Listeners;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Auth\Events\Registered;

/**
 * Self-registered users get the default role.
 */
class AssignDefaultRole
{
    public function handle(Registered $event): void
    {
        $user = $event->user;

        if ($user instanceof User && $user->roles()->doesntExist()) {
            $user->assignRole(Role::default()->value);
        }
    }
}
