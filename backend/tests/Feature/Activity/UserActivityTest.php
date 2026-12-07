<?php

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Spatie\Activitylog\Models\Activity;

function userActivities(User $user): Collection
{
    return Activity::query()
        ->where('log_name', 'users')
        ->where('subject_type', $user->getMorphClass())
        ->where('subject_id', $user->id)
        ->orderBy('id')
        ->get();
}

it('logs the creation of a user without secrets', function () {
    $user = User::factory()->create(['name' => 'Jane Doe']);

    $activity = userActivities($user)->sole();

    expect($activity->event)->toBe('created')
        ->and($activity->attribute_changes['attributes'])->toHaveKeys(['name', 'email', 'email_verified_at'])
        ->and($activity->attribute_changes['attributes']['name'])->toBe('Jane Doe')
        ->and($activity->attribute_changes->toJson())
        ->not->toContain('password')
        ->not->toContain('remember_token');
});

it('logs name changes with old and new values but never the password', function () {
    $user = User::factory()->create(['name' => 'Old Name']);

    $user->update(['name' => 'New Name', 'password' => 'a-brand-new-password']);

    $activity = userActivities($user)->last();

    expect($activity->event)->toBe('updated')
        ->and($activity->attribute_changes['attributes'])->toBe(['name' => 'New Name'])
        ->and($activity->attribute_changes['old'])->toBe(['name' => 'Old Name'])
        ->and($activity->attribute_changes->toJson())->not->toContain('password')
        ->and($activity->properties->toJson())->not->toContain('password');
});

it('does not log an update that only changes the password', function () {
    $user = User::factory()->create();

    $user->update(['password' => 'a-brand-new-password']);
    $user->forceFill(['remember_token' => 'new-token'])->save();

    expect(userActivities($user)->pluck('event')->all())->toBe(['created']);
});

it('logs the deletion of a user', function () {
    $user = User::factory()->create();

    $user->delete();

    $activity = userActivities($user)->last();

    expect($activity->event)->toBe('deleted')
        ->and($activity->attribute_changes['old']['email'])->toBe($user->email);
});

it('records the authenticated user as causer of a change', function () {
    $admin = User::factory()->admin()->create();
    $user = User::factory()->create();

    $this->actingAs($admin, 'web');
    $user->update(['name' => 'Renamed']);

    expect(userActivities($user)->last()->causer_id)->toBe($admin->id);
});
