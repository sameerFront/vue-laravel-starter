<?php

use App\Models\User;

it('issues the CSRF cookie for the SPA', function () {
    $this->fromSpa()->get('/sanctum/csrf-cookie')
        ->assertNoContent()
        ->assertCookie('XSRF-TOKEN');
});

it('returns 401 for guests asking for the current user', function () {
    $this->fromSpa()->getJson('/api/user')->assertUnauthorized();
});

it('returns the current user resource', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')
        ->fromSpa()
        ->getJson('/api/user')
        ->assertOk()
        ->assertExactJson(['data' => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
            'avatar_url' => null,
            'created_at' => $user->created_at?->toIso8601String(),
            'roles' => ['user'],
            'permissions' => ['dashboard.view'],
        ]]);
});

it('logs out and invalidates the session', function () {
    $user = User::factory()->create();
    $this->actingAs($user, 'web');

    $this->fromSpa()->postJson('/api/logout')->assertNoContent();

    $this->assertGuest('web');

    app('auth')->forgetGuards();
    $this->fromSpa()->getJson('/api/user')->assertUnauthorized();
});

it('requires authentication to log out', function () {
    $this->fromSpa()->postJson('/api/logout')->assertUnauthorized();
});
