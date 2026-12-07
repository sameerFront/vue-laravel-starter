<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
});

/**
 * @param  array<string, string|null>  $overrides
 * @return array<string, string|null>
 */
function newUserPayload(array $overrides = []): array
{
    return [
        'name' => 'Nora New',
        'email' => 'nora@example.com',
        'password' => 'a-strong-password-123',
        'password_confirmation' => 'a-strong-password-123',
        'role' => Role::User->value,
        ...$overrides,
    ];
}

it('rejects guests', function () {
    $this->fromSpa()->postJson('/api/users', newUserPayload())->assertUnauthorized();
});

it('forbids regular users', function () {
    $this->actingAs(User::factory()->regular()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload())
        ->assertForbidden();

    expect(User::where('email', 'nora@example.com')->exists())->toBeFalse();
});

it('lets admins create a user with any role', function (Role $role) {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload(['role' => $role->value]))
        ->assertCreated()
        ->assertJsonPath('data.name', 'Nora New')
        ->assertJsonPath('data.email', 'nora@example.com')
        ->assertJsonPath('data.roles', [$role->value])
        ->assertJsonMissingPath('data.password');

    $user = User::where('email', 'nora@example.com')->sole();

    expect($user->hasRole($role->value))->toBeTrue()
        ->and(Hash::check('a-strong-password-123', $user->password))->toBeTrue();
})->with(Role::cases());

it('marks staff-created users as verified without sending a verification email', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload())
        ->assertCreated()
        ->assertJsonPath('data.email_verified_at', fn (?string $value) => $value !== null);

    expect(User::where('email', 'nora@example.com')->sole()->hasVerifiedEmail())->toBeTrue();

    Notification::assertNothingSent();
});

it('lets managers create managers and regular users', function (Role $role) {
    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload(['role' => $role->value]))
        ->assertCreated()
        ->assertJsonPath('data.roles', [$role->value]);
})->with([Role::Manager, Role::User]);

it('does not let managers create admins', function () {
    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload(['role' => Role::Admin->value]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('role');

    expect(User::where('email', 'nora@example.com')->exists())->toBeFalse();
});

it('validates the payload', function (array $overrides, string $field) {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'name too long' => [['name' => str_repeat('a', 256)], 'name'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'uppercase email' => [['email' => 'Nora@Example.com'], 'email'],
    'weak password' => [['password' => 'short', 'password_confirmation' => 'short'], 'password'],
    'unconfirmed password' => [['password_confirmation' => 'something-else-123'], 'password'],
    'missing role' => [['role' => null], 'role'],
    'unknown role' => [['role' => 'superuser'], 'role'],
]);

it('rejects an email that is already taken', function () {
    User::factory()->create(['email' => 'nora@example.com']);

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload())
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('rejects the email of a soft-deleted user', function () {
    User::factory()->create(['email' => 'nora@example.com'])->delete();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->postJson('/api/users', newUserPayload())
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});
