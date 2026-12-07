<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\User;
use App\Services\DashboardStats;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Demo accounts (password: "password"), one per role.
     */
    public const DEMO_USERS = [
        ['name' => 'Admin User', 'email' => 'admin@example.com', 'role' => Role::Admin],
        ['name' => 'Manager User', 'email' => 'manager@example.com', 'role' => Role::Manager],
        ['name' => 'Regular User', 'email' => 'user@example.com', 'role' => Role::User],
    ];

    public function run(): void
    {
        $this->call(RolesAndPermissionsSeeder::class);

        foreach (self::DEMO_USERS as $demo) {
            $user = User::firstOrCreate(
                ['email' => $demo['email']],
                ['name' => $demo['name'], 'password' => 'password', 'email_verified_at' => now()],
            );

            $user->syncRoles($demo['role']->value);
        }

        // Demo mode (APP_DEMO=true): ~50 more users and two months of activity.
        if (config('app.demo')) {
            $this->call(DemoSeeder::class);
        }

        // Model events are off while seeding, so the cached numbers aren't busted on their own.
        DashboardStats::forget();
    }
}
