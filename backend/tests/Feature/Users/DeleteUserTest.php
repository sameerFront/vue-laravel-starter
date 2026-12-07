<?php

use App\Enums\Permission;
use App\Models\User;

it('rejects guests', function () {
    $target = User::factory()->create();

    $this->fromSpa()->deleteJson("/api/users/{$target->id}")->assertUnauthorized();
});

it('prevents non-admin from deleting users', function () {
    $user = User::factory()->regular()->create();
    $target = User::factory()->create();

    $this->actingAs($user, 'web')->fromSpa()->deleteJson("/api/users/{$target->id}")->assertForbidden();
});

it('forbids managers from deleting users', function () {
    $target = User::factory()->regular()->create();

    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->deleteJson("/api/users/{$target->id}")
        ->assertForbidden();

    $this->assertNotSoftDeleted($target);
});

it('lets admins soft delete a user', function () {
    $target = User::factory()->regular()->create();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->deleteJson("/api/users/{$target->id}")
        ->assertNoContent();

    $this->assertSoftDeleted($target);
});

it('lets an admin delete another admin while one remains', function () {
    $target = User::factory()->admin()->create();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->deleteJson("/api/users/{$target->id}")
        ->assertNoContent();

    $this->assertSoftDeleted($target);
});

it('does not let anyone delete their own account', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->deleteJson("/api/users/{$admin->id}")
        ->assertForbidden()
        ->assertJsonPath('message', __('You cannot delete your own account.'));

    $this->assertNotSoftDeleted($admin);
});

it('explains the self-delete denial in Arabic', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->deleteJson("/api/users/{$admin->id}", [], ['Accept-Language' => 'ar'])
        ->assertForbidden()
        ->assertJsonPath('message', 'لا يمكنك حذف حسابك الخاص.');
});

it('never deletes the last admin', function () {
    // Only reachable by someone holding users.delete without being an Admin.
    $admin = User::factory()->admin()->create();
    $actor = User::factory()->manager()->create();
    $actor->givePermissionTo(Permission::UsersDelete->value);

    $this->actingAs($actor, 'web')->fromSpa()
        ->deleteJson("/api/users/{$admin->id}")
        ->assertForbidden()
        ->assertJsonPath('message', __('The last administrator cannot be deleted.'));

    $this->assertNotSoftDeleted($admin);
});

it('only lets admins delete an admin', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->create();
    $actor = User::factory()->manager()->create();
    $actor->givePermissionTo(Permission::UsersDelete->value);

    $this->actingAs($actor, 'web')->fromSpa()
        ->deleteJson("/api/users/{$admin->id}")
        ->assertForbidden();

    $this->assertNotSoftDeleted($admin);
});

it('returns 404 for an already deleted user', function () {
    $target = User::factory()->create();
    $target->delete();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->deleteJson("/api/users/{$target->id}")
        ->assertNotFound();
});

it('stops a deleted user from logging in', function () {
    $user = User::factory()->create(['email' => 'gone@example.com', 'password' => 'password123']);
    $user->delete();

    $this->fromSpa()->postJson('/api/login', ['email' => 'gone@example.com', 'password' => 'password123'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => __('auth.failed')]);

    $this->assertGuest('web');
});

it('ends the existing session of a deleted user', function () {
    $user = User::factory()->create(['email' => 'gone@example.com', 'password' => 'password123']);

    $this->fromSpa()->postJson('/api/login', ['email' => 'gone@example.com', 'password' => 'password123'])->assertOk();
    $this->fromSpa()->getJson('/api/user')->assertOk();

    $user->delete();
    // Drop the user cached on the guard, as a fresh request would.
    $this->app['auth']->forgetGuards();

    $this->fromSpa()->getJson('/api/user')->assertUnauthorized();
});
