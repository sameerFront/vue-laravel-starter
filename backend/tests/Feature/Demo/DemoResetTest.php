<?php

use App\Actions\Profile\UpdateAvatar;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * migrate:fresh can't run inside the transaction RefreshDatabase wraps each test
 * in (SQLite refuses to VACUUM there). Once it's gone, RefreshDatabase rebuilds
 * the schema before the next test, so the reset doesn't leak into other tests.
 */
function leaveTestTransaction(): void
{
    DB::rollBack(0);
}

beforeEach(function () {
    Storage::fake(UpdateAvatar::DISK);
    Storage::disk(UpdateAvatar::DISK)->put(UpdateAvatar::DIRECTORY.'/someone.png', 'image');
});

it('refuses to run when demo mode is off', function () {
    config(['app.demo' => false]);
    $user = User::factory()->create();

    expect(Artisan::call('demo:reset', ['--force' => true]))->toBe(1)
        ->and(Artisan::output())->toContain('APP_DEMO=true');

    expect(User::query()->whereKey($user->id)->exists())->toBeTrue();
    Storage::disk(UpdateAvatar::DISK)->assertExists(UpdateAvatar::DIRECTORY.'/someone.png');
});

it('rebuilds the demo data and deletes uploaded avatars', function () {
    config(['app.demo' => true]);
    leaveTestTransaction();
    $user = User::factory()->create(['email' => 'real.person@example.org']);

    expect(Artisan::call('demo:reset', ['--force' => true]))->toBe(0)
        ->and(Artisan::output())->toContain('Demo data reset');

    expect(User::query()->where('email', $user->email)->exists())->toBeFalse()
        ->and(User::withTrashed()->count())->toBe(count(DatabaseSeeder::DEMO_USERS) + DemoSeeder::USERS);

    foreach (DatabaseSeeder::DEMO_USERS as $demo) {
        expect(User::query()->where('email', $demo['email'])->sole()->hasRole($demo['role']->value))->toBeTrue();
    }

    Storage::disk(UpdateAvatar::DISK)->assertMissing(UpdateAvatar::DIRECTORY.'/someone.png');
});
