<?php

use App\Models\User;
use App\Notifications\Auth\QueuedVerifyEmail;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
});

it('returns 401 for guests on every profile endpoint', function (string $method, string $uri) {
    $this->fromSpa()->json($method, $uri)->assertUnauthorized();
})->with([
    'update profile' => ['PUT', '/api/profile'],
    'upload avatar' => ['POST', '/api/profile/avatar'],
    'delete avatar' => ['DELETE', '/api/profile/avatar'],
    'update password' => ['PUT', '/api/profile/password'],
]);

it('updates the name and returns the user resource', function () {
    $user = User::factory()->regular()->create(['name' => 'Old Name']);

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', ['name' => 'New Name', 'email' => $user->email])
        ->assertOk()
        ->assertJsonPath('data.id', $user->id)
        ->assertJsonPath('data.name', 'New Name');

    expect($user->fresh()->name)->toBe('New Name');
});

it('clears verification and sends a verification email when the email changes', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', ['name' => $user->name, 'email' => 'new@example.com'])
        ->assertOk()
        ->assertJsonPath('data.email', 'new@example.com')
        ->assertJsonPath('data.email_verified_at', null);

    expect($user->fresh())
        ->email->toBe('new@example.com')
        ->email_verified_at->toBeNull();

    Notification::assertSentTo($user, QueuedVerifyEmail::class);
});

it('keeps verification and sends nothing when the email is unchanged', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', ['name' => 'Another Name', 'email' => $user->email])
        ->assertOk();

    expect($user->fresh()->email_verified_at)->not->toBeNull();

    Notification::assertNothingSent();
});

it('rejects an email that belongs to another user', function () {
    User::factory()->create(['email' => 'taken@example.com']);
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', ['name' => $user->name, 'email' => 'taken@example.com'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    Notification::assertNothingSent();
});

it('validates the name and email', function (array $payload, string $field) {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', [...['name' => 'Valid', 'email' => 'valid@example.com'], ...$payload])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'name too long' => [['name' => str_repeat('a', 256)], 'name'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'uppercase email' => [['email' => 'Upper@Example.com'], 'email'],
]);

it('returns Arabic validation messages when Accept-Language is ar', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->putJson('/api/profile', ['name' => '', 'email' => $user->email], ['Accept-Language' => 'ar'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.name.0', __('validation.required', ['attribute' => __('validation.attributes.name', [], 'ar')], 'ar'));
});
