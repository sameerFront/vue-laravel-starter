<?php

use App\Enums\Role;
use App\Models\User;
use App\Notifications\Auth\QueuedVerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Spatie\Activitylog\Models\Activity;

beforeEach(function () {
    Notification::fake();

    $this->target = User::factory()->regular()->create([
        'name' => 'Old Name',
        'email' => 'target@example.com',
        'password' => 'the-original-password',
    ]);
});

/**
 * @param  array<string, string|null>  $overrides
 * @return array<string, string|null>
 */
function updatePayload(User $user, array $overrides = []): array
{
    return ['name' => $user->name, 'email' => $user->email, ...$overrides];
}

it('rejects guests', function () {
    $this->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target))
        ->assertUnauthorized();
});

it('forbids regular users', function () {
    $this->actingAs(User::factory()->regular()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['name' => 'Hacked']))
        ->assertForbidden();

    expect($this->target->fresh()->name)->toBe('Old Name');
});

it('lets admins and managers update a regular user', function (string $actor) {
    $this->actingAs(User::factory()->{$actor}()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['name' => 'New Name']))
        ->assertOk()
        ->assertJsonPath('data.id', $this->target->id)
        ->assertJsonPath('data.name', 'New Name')
        ->assertJsonPath('data.roles', [Role::User->value]);

    expect($this->target->fresh()->name)->toBe('New Name');
})->with(['admin', 'manager']);

it('lets managers update other managers', function () {
    $other = User::factory()->manager()->create();

    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$other->id}", updatePayload($other, ['name' => 'Renamed']))
        ->assertOk()
        ->assertJsonPath('data.name', 'Renamed');
});

it('forbids managers from updating an admin', function () {
    $admin = User::factory()->admin()->create(['name' => 'Ada Admin']);

    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$admin->id}", updatePayload($admin, ['name' => 'Renamed']))
        ->assertForbidden();

    expect($admin->fresh()->name)->toBe('Ada Admin');
});

it('does not let managers promote anyone to admin', function () {
    $this->actingAs(User::factory()->manager()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['role' => Role::Admin->value]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('role');

    expect($this->target->fresh()->hasRole(Role::Admin->value))->toBeFalse();
});

it('syncs the role when given', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['role' => Role::Manager->value]))
        ->assertOk()
        ->assertJsonPath('data.roles', [Role::Manager->value])
        ->assertJsonPath('data.permissions', fn (array $permissions) => in_array('users.create', $permissions, true));

    expect($this->target->fresh()->getRoleNames()->all())->toBe([Role::Manager->value]);
});

it('keeps the role when none is given', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target))
        ->assertOk()
        ->assertJsonPath('data.roles', [Role::User->value]);
});

it('does not let the last admin be demoted', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->putJson("/api/users/{$admin->id}", updatePayload($admin, ['role' => Role::Manager->value]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['role' => __('The last administrator cannot be demoted.')]);

    expect($admin->fresh()->hasRole(Role::Admin->value))->toBeTrue();
});

it('lets an admin be demoted while another admin remains', function () {
    $admin = User::factory()->admin()->create();
    $other = User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->putJson("/api/users/{$other->id}", updatePayload($other, ['role' => Role::Manager->value]))
        ->assertOk()
        ->assertJsonPath('data.roles', [Role::Manager->value]);
});

it('changes the password only when one is given', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['password' => null]))
        ->assertOk();

    expect(Hash::check('the-original-password', $this->target->fresh()->password))->toBeTrue();

    $this->actingAs($admin, 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, [
            'password' => 'a-brand-new-password-1',
            'password_confirmation' => 'a-brand-new-password-1',
        ]))
        ->assertOk();

    expect(Hash::check('a-brand-new-password-1', $this->target->fresh()->password))->toBeTrue();
});

it('clears verification and sends a verification email when the email changes', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['email' => 'changed@example.com']))
        ->assertOk()
        ->assertJsonPath('data.email', 'changed@example.com')
        ->assertJsonPath('data.email_verified_at', null);

    expect($this->target->fresh()->hasVerifiedEmail())->toBeFalse();

    Notification::assertSentTo($this->target, QueuedVerifyEmail::class);
});

it('keeps verification and sends nothing when the email is unchanged', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['name' => 'Another Name']))
        ->assertOk();

    expect($this->target->fresh()->hasVerifiedEmail())->toBeTrue();

    Notification::assertNothingSent();
});

it('records the change in the activity log', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin, 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['name' => 'New Name']))
        ->assertOk();

    $activity = Activity::query()
        ->where('log_name', 'users')
        ->where('event', 'updated')
        ->whereMorphedTo('subject', $this->target)
        ->sole();

    expect($activity->causer?->is($admin))->toBeTrue()
        ->and($activity->attribute_changes['attributes'])->toBe(['name' => 'New Name']);
});

it('validates the payload', function (array $overrides, string $field) {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, $overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'invalid email' => [['email' => 'not-an-email'], 'email'],
    'weak password' => [['password' => 'short', 'password_confirmation' => 'short'], 'password'],
    'unconfirmed password' => [['password' => 'a-brand-new-password-1'], 'password'],
    'empty role' => [['role' => ''], 'role'],
    'unknown role' => [['role' => 'superuser'], 'role'],
]);

it('accepts the user keeping their own email', function () {
    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target))
        ->assertOk();
});

it('rejects an email that belongs to another user, even a soft-deleted one', function () {
    User::factory()->create(['email' => 'gone@example.com'])->delete();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target, ['email' => 'gone@example.com']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('returns 404 for a soft-deleted user', function () {
    $this->target->delete();

    $this->actingAs(User::factory()->admin()->create(), 'web')->fromSpa()
        ->putJson("/api/users/{$this->target->id}", updatePayload($this->target))
        ->assertNotFound();
});
