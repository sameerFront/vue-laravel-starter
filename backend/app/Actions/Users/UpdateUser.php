<?php

namespace App\Actions\Users;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class UpdateUser
{
    /**
     * Update another user's account. The password is only re-hashed when a new
     * one is given and the role only synced when present. A new email address
     * must be verified again, exactly like a profile update.
     *
     * @param  array{name: string, email: string, password?: string|null, role?: string}  $data
     */
    public function handle(User $user, array $data): User
    {
        $emailChanged = DB::transaction(function () use ($user, $data): bool {
            $user->fill([
                'name' => $data['name'],
                'email' => $data['email'],
            ]);

            if (filled($data['password'] ?? null)) {
                $user->password = $data['password'];
            }

            $emailChanged = $user->isDirty('email');

            if ($emailChanged) {
                $user->email_verified_at = null;
            }

            $user->save();

            if (isset($data['role'])) {
                $user->syncRoles([Role::from($data['role'])->value]);
            }

            return $emailChanged;
        });

        if ($emailChanged) {
            $user->sendEmailVerificationNotification();
        }

        return $user;
    }
}
