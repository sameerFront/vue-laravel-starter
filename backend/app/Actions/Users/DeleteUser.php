<?php

namespace App\Actions\Users;

use App\Models\User;

class DeleteUser
{
    /**
     * Soft delete the account: the row and its audit trail are kept, but the
     * user can no longer log in and any open session stops resolving.
     */
    public function handle(User $user): void
    {
        $user->delete();
    }
}
