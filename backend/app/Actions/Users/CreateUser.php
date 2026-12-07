<?php

namespace App\Actions\Users;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CreateUser
{
    /**
     * Create an account on behalf of a staff member and give it a role.
     *
     * The email is marked as verified straight away: accounts created by staff
     * are trusted, so no verification email is sent (unlike self sign-up).
     *
     * @param  array{name: string, email: string, password: string, role: string}  $data
     */
    public function handle(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $user = new User([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);
            $user->email_verified_at = now();
            $user->save();

            $user->assignRole(Role::from($data['role'])->value);

            return $user;
        });
    }
}
