<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\User;

beforeEach(function () {
    $this->target = User::factory()->manager()->create(['name' => 'Morgan Manager']);
});

it('rejects guests', function () {
    $this->fromSpa()->getJson("/api/users/{$this->target->id}")->assertUnauthorized();
});

it('forbids users without the users.view permission', function () {
    $this->actingAs(User::factory()->regular()->create(), 'web')
        ->fromSpa()
        ->getJson("/api/users/{$this->target->id}")
        ->assertForbidden();
});

it('shows a user to admins and managers', function (string $state) {
    $this->actingAs(User::factory()->{$state}()->create(), 'web')
        ->fromSpa()
        ->getJson("/api/users/{$this->target->id}")
        ->assertOk()
        ->assertJsonPath('data.id', $this->target->id)
        ->assertJsonPath('data.name', 'Morgan Manager')
        ->assertJsonPath('data.roles', [Role::Manager->value])
        ->assertJsonPath('data.permissions', collect(Role::Manager->permissions())
            ->map(fn (Permission $permission) => $permission->value)->sort()->values()->all())
        ->assertJsonMissingPath('data.password');
})->with(['admin', 'manager']);

it('returns 404 for a missing user', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')
        ->fromSpa()
        ->getJson('/api/users/999999')
        ->assertNotFound();
});
