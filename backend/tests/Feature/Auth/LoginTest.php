<?php

use App\Actions\Auth\LoginUser;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create([
        'email' => 'admin@example.com',
        'password' => 'password123',
    ]);
});

it('logs in with valid credentials', function () {
    $this->fromSpa()->postJson('/api/login', [
        'email' => 'admin@example.com',
        'password' => 'password123',
    ])
        ->assertOk()
        ->assertJsonPath('data.id', $this->user->id)
        ->assertJsonMissingPath('data.password');

    $this->assertAuthenticatedAs($this->user, 'web');
});

it('rejects a wrong password with a validation error', function () {
    $this->fromSpa()->postJson('/api/login', [
        'email' => 'admin@example.com',
        'password' => 'wrong-password',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => __('auth.failed')]);

    $this->assertGuest('web');
});

it('requires email and password', function () {
    $this->fromSpa()->postJson('/api/login', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password']);
});

it('throttles after too many failed attempts', function () {
    $attempt = fn () => $this->fromSpa()->postJson('/api/login', [
        'email' => 'admin@example.com',
        'password' => 'wrong-password',
    ]);

    foreach (range(1, LoginUser::MAX_ATTEMPTS) as $_) {
        $attempt()->assertUnprocessable();
    }

    $attempt()
        ->assertTooManyRequests()
        ->assertHeader('Retry-After');

    // Even the right password is blocked while locked out.
    $this->fromSpa()->postJson('/api/login', [
        'email' => 'admin@example.com',
        'password' => 'password123',
    ])->assertTooManyRequests();
});

it('clears the throttle after a successful login', function () {
    foreach (range(1, LoginUser::MAX_ATTEMPTS - 1) as $_) {
        $this->fromSpa()->postJson('/api/login', ['email' => 'admin@example.com', 'password' => 'nope'])
            ->assertUnprocessable();
    }

    $this->fromSpa()->postJson('/api/login', ['email' => 'admin@example.com', 'password' => 'password123'])
        ->assertOk();

    expect(RateLimiter::attempts('admin@example.com|127.0.0.1'))->toBe(0);
});

it('regenerates the session on login', function () {
    $this->fromSpa()->get('/sanctum/csrf-cookie');
    $before = session()->getId();

    $this->fromSpa()->postJson('/api/login', ['email' => 'admin@example.com', 'password' => 'password123'])
        ->assertOk();

    expect(session()->getId())->not->toBe($before);
});
