<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Models\User;

class UserPolicy
{
    /**
     * Whether the user may list users.
     */
    public function viewAny(User $user): bool
    {
        return $user->can(Permission::UsersView->value);
    }

    /**
     * Whether the user may see a single user's details.
     */
    public function view(User $user, User $model): bool
    {
        return $user->can(Permission::UsersView->value);
    }
}
