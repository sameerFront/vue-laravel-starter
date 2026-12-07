<?php

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

$payload = fn (array $overrides = []) => [
    'current_password' => 'password',
    'password' => 'new-password-123',
    'password_confirmation' => 'new-password-123',
    ...$overrides,
];

it('rejects a wrong current password', function () use ($payload) {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile/password', $payload(['current_password' => 'wrong-password']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('current_password');

    expect(Hash::check('password', $user->fresh()->password))->toBeTrue();
});

it('rejects a mismatched confirmation', function () use ($payload) {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile/password', $payload(['password_confirmation' => 'something-else']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('password');
});

it('updates the password and keeps the current session signed in', function () use ($payload) {
    $user = User::factory()->regular()->create(['remember_token' => 'old-remember-token']);

    // Prime the session so Sanctum's AuthenticateSession stores the password hash.
    $this->actingAs($user, 'web')->fromSpa()->getJson('/api/user')->assertOk();

    $this->putJson('/api/profile/password', $payload())->assertNoContent();

    $fresh = $user->fresh();
    expect(Hash::check('new-password-123', $fresh->password))->toBeTrue()
        ->and($fresh->remember_token)->not->toBe('old-remember-token');

    // Re-resolve the user from the database, as the next real request would.
    $this->actingAs($fresh, 'web')->getJson('/api/user')->assertOk();
});

it('signs out other sessions that still carry the old password hash', function () use ($payload) {
    $user = User::factory()->regular()->create();
    $oldHash = Auth::guard('web')->hashPasswordForCookie($user->password);

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile/password', $payload())
        ->assertNoContent();

    // Simulate another device whose session was created with the old password.
    session()->put('password_hash_web', $oldHash);

    $this->actingAs($user->fresh(), 'web')->getJson('/api/user')->assertUnauthorized();
});
