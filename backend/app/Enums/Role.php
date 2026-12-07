<?php

namespace App\Enums;

use App\Models\User;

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
     * Roles the given staff member may hand out: only an Admin can create or
     * promote another Admin, so nobody can grant more than they hold.
     *
     * @return list<self>
     */
    public static function assignableBy(User $actor): array
    {
        return $actor->isAdmin() ? self::cases() : [self::Manager, self::User];
    }

    /**
     * Role given to people who sign up themselves.
     */
    public static function default(): self
    {
        return self::User;
    }
}
