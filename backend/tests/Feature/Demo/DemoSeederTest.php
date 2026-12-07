<?php

use App\Enums\ActivityLogName;
use App\Enums\AuthActivityEvent;
use App\Enums\Role;
use App\Models\User;
use App\Services\DashboardStats;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Enums\ActivityEvent;
use Spatie\Activitylog\Models\Activity;

function seedDemo(): void
{
    config(['app.demo' => true]);

    test()->seed(DatabaseSeeder::class);
}

beforeEach(function () {
    $this->freezeTime();
});

it('only seeds the demo accounts when demo mode is off', function () {
    config(['app.demo' => false]);

    $this->seed(DatabaseSeeder::class);

    expect(User::withTrashed()->orderBy('id')->pluck('email')->all())
        ->toBe(array_column(DatabaseSeeder::DEMO_USERS, 'email'))
        ->and(Activity::query()->count())->toBe(0);
});

it('seeds the demo users on top of the demo accounts', function () {
    seedDemo();

    $demoAccounts = count(DatabaseSeeder::DEMO_USERS);

    expect(User::withTrashed()->count())->toBe($demoAccounts + DemoSeeder::USERS)
        ->and(User::onlyTrashed()->count())->toBe(DemoSeeder::DELETED)
        ->and(User::withTrashed()->whereNull('email_verified_at')->count())->toBe(DemoSeeder::UNVERIFIED)
        ->and(User::withTrashed()->role(Role::Admin->value)->count())->toBe(1 + DemoSeeder::ADMINS)
        ->and(User::withTrashed()->role(Role::Manager->value)->count())->toBe(1 + DemoSeeder::MANAGERS)
        ->and(User::withTrashed()->role(Role::User->value)->count())
        ->toBe(1 + DemoSeeder::USERS - DemoSeeder::ADMINS - DemoSeeder::MANAGERS);

    foreach (DatabaseSeeder::DEMO_USERS as $demo) {
        expect(User::query()->where('email', $demo['email'])->sole()->hasRole($demo['role']->value))->toBeTrue();
    }
});

it('gives every demo user a unique email and a signup date within the last 60 days', function () {
    seedDemo();

    $users = User::withTrashed()->get();

    expect($users->pluck('email')->unique())->toHaveCount($users->count())
        ->and($users->every(fn (User $user) => str_ends_with($user->email, '@example.com')))->toBeTrue()
        ->and($users->min('created_at')->greaterThanOrEqualTo(now()->subDays(DemoSeeder::DAYS)))->toBeTrue()
        ->and($users->max('created_at')->lessThanOrEqualTo(now()))->toBeTrue()
        // Arabic names are written in Arabic script.
        ->and($users->filter(fn (User $user) => preg_match('/\p{Arabic}/u', $user->name) === 1)->count())
        ->toBeGreaterThanOrEqual(intdiv(DemoSeeder::USERS, 3));
});

it('records a consistent activity history over the last 60 days', function () {
    seedDemo();

    $count = fn (ActivityLogName $log, string $event) => Activity::query()
        ->where('log_name', $log->value)
        ->where('event', $event)
        ->count();

    expect($count(ActivityLogName::Users, ActivityEvent::Created->value))->toBe(User::withTrashed()->count())
        ->and($count(ActivityLogName::Users, ActivityEvent::Updated->value))->toBeGreaterThan(0)
        ->and($count(ActivityLogName::Users, ActivityEvent::Deleted->value))->toBe(DemoSeeder::DELETED);

    foreach (AuthActivityEvent::cases() as $event) {
        expect($count(ActivityLogName::Auth, $event->value))->toBeGreaterThan(0);
    }

    expect(Activity::query()->min('created_at'))->toBeGreaterThanOrEqual(now()->subDays(DemoSeeder::DAYS)->toDateTimeString())
        ->and(Activity::query()->max('created_at'))->toBeLessThanOrEqual(now()->toDateTimeString());

    // Nobody does anything before they joined (or after they were deleted).
    User::withTrashed()->get()->each(function (User $user) {
        $actions = Activity::query()->where('causer_type', $user->getMorphClass())->where('causer_id', $user->id);

        expect((clone $actions)->min('created_at'))->toBeGreaterThanOrEqual($user->created_at->toDateTimeString());

        if ($user->deleted_at !== null) {
            expect((clone $actions)->max('created_at'))->toBeLessThanOrEqual($user->deleted_at->toDateTimeString());
        }
    });

    // Failed attempts carry the attempted email and no causer, like the real listener.
    Activity::query()->where('event', AuthActivityEvent::LoginFailed->value)->get()
        ->each(fn (Activity $activity) => expect($activity->causer_id)->toBeNull()
            ->and($activity->getProperty('email'))->toBeString());

    // Deleted users keep their last known values in the audit trail.
    User::onlyTrashed()->get()->each(fn (User $user) => expect(
        Activity::query()->where('event', ActivityEvent::Deleted->value)->where('subject_id', $user->id)->sole()
            ->attribute_changes['old']['email'],
    )->toBe($user->email));
});

it('produces the same demo users on every run', function () {
    $snapshot = fn () => User::withTrashed()->orderBy('id')->get()
        ->map(fn (User $user) => [$user->name, $user->email, $user->getRoleNames()->all(), $user->trashed()])
        ->all();

    seedDemo();
    $first = $snapshot();

    DB::table(config('permission.table_names.model_has_roles'))->delete();
    Activity::query()->delete();
    User::withTrashed()->forceDelete();

    seedDemo();

    expect($snapshot())->toBe($first);
});

it('clears the cached dashboard stats', function () {
    Cache::put(DashboardStats::CACHE_KEY, ['stale' => true]);

    seedDemo();

    expect(Cache::has(DashboardStats::CACHE_KEY))->toBeFalse();
});
