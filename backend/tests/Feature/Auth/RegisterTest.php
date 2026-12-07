<?php

use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Event;

$payload = fn (array $overrides = []) => [
    'name' => 'Sara Ahmed',
    'email' => 'sara@example.com',
    'password' => 'password123',
    'password_confirmation' => 'password123',
    ...$overrides,
];

it('registers a user, logs them in and returns the user resource', function () use ($payload) {
    Event::fake([Registered::class]);

    $this->fromSpa()->postJson('/api/register', $payload())
        ->assertCreated()
        ->assertExactJsonStructure(['data' => ['id', 'name', 'email', 'email_verified_at', 'avatar_url', 'created_at', 'roles', 'permissions']])
        ->assertJsonPath('data.email', 'sara@example.com');

    $user = User::where('email', 'sara@example.com')->firstOrFail();

    $this->assertAuthenticatedAs($user, 'web');
    expect(Hash::check('password123', $user->password))->toBeTrue();
    Event::assertDispatched(Registered::class, fn (Registered $event) => $event->user->is($user));
});

it('validates the registration payload', function (array $overrides, string $field) use ($payload) {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->fromSpa()->postJson('/api/register', $payload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    $this->assertGuest('web');
})->with([
    'missing name' => [['name' => ''], 'name'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'uppercase email' => [['email' => 'Sara@Example.com'], 'email'],
    'taken email' => [['email' => 'taken@example.com'], 'email'],
    'short password' => [['password' => 'short', 'password_confirmation' => 'short'], 'password'],
    'unconfirmed password' => [['password_confirmation' => 'different123'], 'password'],
]);

it('rejects session auth requests that are not from the SPA', function () use ($payload) {
    $this->postJson('/api/register', $payload())
        ->assertBadRequest()
        ->assertJsonPath('message', fn (string $message) => str_contains($message, 'stateful'));

    expect(User::count())->toBe(0);
});
