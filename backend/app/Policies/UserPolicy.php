<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Models\User;
use Illuminate\Auth\Access\Response;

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

    /**
     * Whether the user may create users. Which roles they may hand out is a
     * validation concern (422), see Role::assignableBy().
     */
    public function create(User $user): bool
    {
        return $user->can(Permission::UsersCreate->value);
    }

    /**
     * Whether the user may update an account. Only an Admin may touch an Admin.
     */
    public function update(User $user, User $model): bool
    {
        return $user->can(Permission::UsersUpdate->value)
            && ($user->isAdmin() || ! $model->isAdmin());
    }

    /**
     * Whether the user may delete an account. Nobody can delete themselves,
     * the last Admin is never deleted and only an Admin may delete an Admin.
     */
    public function delete(User $user, User $model): Response
    {
        if (! $user->can(Permission::UsersDelete->value)) {
            return Response::deny();
        }

        if ($user->is($model)) {
            return Response::deny(__('You cannot delete your own account.'));
        }

        if ($model->isLastAdmin()) {
            return Response::deny(__('The last administrator cannot be deleted.'));
        }

        if ($model->isAdmin() && ! $user->isAdmin()) {
            return Response::deny();
        }

        return Response::allow();
    }
}
