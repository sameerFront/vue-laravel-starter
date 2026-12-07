<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Spatie\Permission\Models\Permission as PermissionModel;
use Spatie\Permission\Models\Role as RoleModel;

it('seeds every role and permission from the enums', function () {
    expect(RoleModel::pluck('name')->sort()->values()->all())
        ->toBe(collect(Role::cases())->pluck('value')->sort()->values()->all())
        ->and(PermissionModel::pluck('name')->sort()->values()->all())
        ->toBe(collect(Permission::values())->sort()->values()->all());
});

it('grants each role exactly its permissions', function (Role $role, array $expected) {
    $granted = RoleModel::findByName($role->value, 'web')->permissions->pluck('name')->sort()->values()->all();

    expect($granted)->toBe(collect($expected)->map->value->sort()->values()->all());
})->with([
    'admin' => [Role::Admin, Permission::cases()],
    'manager' => [Role::Manager, [
        Permission::DashboardView,
        Permission::UsersView,
        Permission::UsersCreate,
        Permission::UsersUpdate,
        Permission::ActivityView,
    ]],
    'user' => [Role::User, [Permission::DashboardView]],
]);

it('does not let managers delete users', function () {
    $manager = User::factory()->manager()->create();

    expect($manager->can(Permission::UsersUpdate->value))->toBeTrue()
        ->and($manager->can(Permission::UsersDelete->value))->toBeFalse();
});

it('is idempotent when seeded again', function () {
    $this->seed(RolesAndPermissionsSeeder::class);
    $this->seed(RolesAndPermissionsSeeder::class);

    expect(RoleModel::count())->toBe(count(Role::cases()))
        ->and(PermissionModel::count())->toBe(count(Permission::cases()));
});

it('creates one demo user per role and can run twice', function () {
    $this->seed(DatabaseSeeder::class);
    $this->seed(DatabaseSeeder::class);

    expect(User::count())->toBe(count(DatabaseSeeder::DEMO_USERS));

    foreach (DatabaseSeeder::DEMO_USERS as $demo) {
        $user = User::where('email', $demo['email'])->firstOrFail();

        expect($user->getRoleNames()->all())->toBe([$demo['role']->value])
            ->and($user->hasVerifiedEmail())->toBeTrue();
    }
});

it('gives self-registered users the default role', function () {
    $this->fromSpa()->postJson('/api/register', [
        'name' => 'New Person',
        'email' => 'new@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])
        ->assertCreated()
        ->assertJsonPath('data.roles', [Role::default()->value])
        ->assertJsonPath('data.permissions', [Permission::DashboardView->value]);
});

it('provides factory states for each role', function () {
    expect(User::factory()->admin()->create()->hasRole(Role::Admin->value))->toBeTrue()
        ->and(User::factory()->manager()->create()->hasRole(Role::Manager->value))->toBeTrue()
        ->and(User::factory()->regular()->create()->hasRole(Role::User->value))->toBeTrue();
});
