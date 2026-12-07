<?php

namespace App\Enums;

/**
 * Application roles. The role → permission matrix lives here so it's versioned
 * with the code and seeded idempotently by RolesAndPermissionsSeeder.
 */
enum Role: string
{
    case Admin = 'admin';
    case Manager = 'manager';
    case User = 'user';

    /**
     * @return list<Permission>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::Admin => Permission::cases(),
            self::Manager => [
                Permission::DashboardView,
                Permission::UsersView,
                Permission::UsersCreate,
                Permission::UsersUpdate,
                Permission::ActivityView,
            ],
            self::User => [
                Permission::DashboardView,
            ],
        };
    }

    /**
     * Role given to people who sign up themselves.
     */
    public static function default(): self
    {
        return self::User;
    }
}
