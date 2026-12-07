<?php

use App\Models\User;
use App\Services\DashboardStats;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

const DASHBOARD_NOW = '2026-12-07 15:30:00';

beforeEach(function () {
    $this->travelTo(Carbon::parse(DASHBOARD_NOW));
});

/**
 * Admin who signed up long ago, so they don't show up in the weekly/daily numbers.
 */
function dashboardViewer(): User
{
    return User::factory()->admin()->create(['created_at' => now()->subDays(100)]);
}

function userCreatedAt(Carbon $at, string $state = 'regular'): User
{
    return User::factory()->{$state}()->create(['created_at' => $at]);
}

/**
 * @return array<string, mixed>
 */
function fetchDashboardStats(User $viewer): array
{
    return test()->actingAs($viewer, 'web')
        ->fromSpa()
        ->getJson('/api/dashboard/stats')
        ->assertOk()
        ->json('data');
}

/**
 * @param  list<array{date: string, count: int}>  $days
 * @return array<string, int>
 */
function nonZeroDays(array $days): array
{
    return collect($days)->filter(fn (array $day) => $day['count'] > 0)->pluck('count', 'date')->all();
}

function countQueries(Closure $callback): int
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $callback();
    $count = count(DB::getQueryLog());
    DB::disableQueryLog();

    return $count;
}

it('rejects guests', function () {
    $this->fromSpa()->getJson('/api/dashboard/stats')->assertUnauthorized();
});

it('forbids users without the dashboard.view permission', function () {
    $this->actingAs(User::factory()->create(), 'web')
        ->fromSpa()
        ->getJson('/api/dashboard/stats')
        ->assertForbidden();
});

it('is available to every role', function (string $state) {
    $this->actingAs(User::factory()->{$state}()->create(), 'web')
        ->fromSpa()
        ->getJson('/api/dashboard/stats')
        ->assertOk();
})->with(['admin', 'manager', 'regular']);

it('returns the stats payload', function () {
    $this->actingAs(dashboardViewer(), 'web')
        ->fromSpa()
        ->getJson('/api/dashboard/stats')
        ->assertOk()
        ->assertExactJsonStructure([
            'data' => [
                'total_users',
                'new_this_week',
                'new_last_week',
                'new_users_change',
                'users_by_role' => ['admin', 'manager', 'user'],
                'signups_per_day' => ['*' => ['date', 'count']],
                'generated_at',
            ],
        ])
        ->assertJsonPath('data.generated_at', now()->toIso8601String());
});

it('computes the numbers for a known set of users', function () {
    $viewer = dashboardViewer();
    userCreatedAt(now()->setTime(9, 0));
    userCreatedAt(now()->subDays(3), 'manager');
    userCreatedAt(now()->subDays(10));
    userCreatedAt(now()->subDays(40));

    $stats = fetchDashboardStats($viewer);

    expect($stats)
        ->total_users->toBe(5)
        ->new_this_week->toBe(2)
        ->new_last_week->toBe(1)
        ->new_users_change->toBe(100.0)
        ->users_by_role->toBe(['admin' => 1, 'manager' => 1, 'user' => 3]);

    expect(nonZeroDays($stats['signups_per_day']))->toBe([
        '2026-11-27' => 1,
        '2026-12-04' => 1,
        '2026-12-07' => 1,
    ]);
});

it('reports zero for roles without users and ignores users without a role', function () {
    $viewer = dashboardViewer();
    User::factory()->create();

    expect(fetchDashboardStats($viewer))
        ->total_users->toBe(2)
        ->users_by_role->toBe(['admin' => 1, 'manager' => 0, 'user' => 0]);
});

it('splits weeks on a rolling 7-day window', function () {
    $viewer = dashboardViewer();
    userCreatedAt(now()->subDays(7));                      // first second of this week
    userCreatedAt(now()->subDays(7)->subSecond());         // last second of last week
    userCreatedAt(now()->subDays(14));                     // first second of last week
    userCreatedAt(now()->subDays(14)->subSecond());        // older, ignored

    expect(fetchDashboardStats($viewer))
        ->new_this_week->toBe(1)
        ->new_last_week->toBe(2)
        ->new_users_change->toBe(-50.0);
});

it('computes the week-over-week change', function (int $thisWeek, int $lastWeek, ?float $change) {
    $viewer = dashboardViewer();
    User::factory()->count($thisWeek)->create(['created_at' => now()->subDays(2)]);
    User::factory()->count($lastWeek)->create(['created_at' => now()->subDays(9)]);

    expect(fetchDashboardStats($viewer))
        ->new_this_week->toBe($thisWeek)
        ->new_last_week->toBe($lastWeek)
        ->new_users_change->toBe($change);
})->with([
    'growth' => [3, 2, 50.0],
    'decline, rounded to one decimal' => [1, 3, -66.7],
    'no change' => [2, 2, 0.0],
    'drop to zero' => [0, 4, -100.0],
    'no baseline' => [3, 0, null],
    'nothing at all' => [0, 0, null],
]);

it('returns 30 zero-filled days, oldest first, ending today', function () {
    $stats = fetchDashboardStats(dashboardViewer());
    $days = $stats['signups_per_day'];

    expect($days)->toHaveCount(30)
        ->and($days[0])->toBe(['date' => '2026-11-08', 'count' => 0])
        ->and($days[29])->toBe(['date' => '2026-12-07', 'count' => 0])
        ->and(collect($days)->sum('count'))->toBe(0)
        ->and(collect($days)->pluck('date')->all())->toBe(
            collect(range(29, 0))->map(fn (int $ago) => now()->subDays($ago)->toDateString())->all(),
        );
});

it('counts signups on the right day within the 30-day window', function () {
    $viewer = dashboardViewer();
    userCreatedAt(now()->subDays(29)->startOfDay());           // first day of the window: included
    userCreatedAt(now()->subDays(30)->endOfDay());             // the day before: excluded
    userCreatedAt(now()->subDays(1)->setTime(23, 59, 59));
    User::factory()->count(2)->create(['created_at' => now()->startOfDay()]);

    $days = fetchDashboardStats($viewer)['signups_per_day'];

    expect($days)->toHaveCount(30)
        ->and(nonZeroDays($days))->toBe([
            '2026-11-08' => 1,
            '2026-12-06' => 1,
            '2026-12-07' => 2,
        ]);
});

it('serves repeated calls from the cache', function () {
    dashboardViewer();
    $stats = app(DashboardStats::class);

    $first = $stats->get();

    expect(countQueries(fn () => expect($stats->get())->toBe($first)))->toBe(0)
        ->and(Cache::has(DashboardStats::CACHE_KEY))->toBeTrue();
});

it('keeps serving cached numbers until the cache expires', function () {
    $viewer = dashboardViewer();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(1);

    // A raw insert fires no model events, so the cache is not busted.
    DB::table('users')->insert([
        'name' => 'Raw', 'email' => 'raw@example.com', 'password' => 'x',
        'created_at' => now(), 'updated_at' => now(),
    ]);
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(1);

    $this->travel(DashboardStats::CACHE_TTL + 1)->seconds();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(2);
});

it('busts the cache when a user is created', function () {
    $viewer = dashboardViewer();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(1);

    User::factory()->create();

    expect(Cache::has(DashboardStats::CACHE_KEY))->toBeFalse()
        ->and(fetchDashboardStats($viewer))
        ->total_users->toBe(2)
        ->new_this_week->toBe(1);
});

it('busts the cache when a user is deleted', function () {
    $viewer = dashboardViewer();
    $user = User::factory()->create();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(2);

    $user->delete();

    expect(Cache::has(DashboardStats::CACHE_KEY))->toBeFalse()
        ->and(fetchDashboardStats($viewer)['total_users'])->toBe(1);
});

it('uses a small, constant number of queries regardless of the user count', function (int $users) {
    User::factory()->count($users)->regular()->create(['created_at' => now()->subDays(5)]);
    DashboardStats::forget();

    $queries = countQueries(fn () => app(DashboardStats::class)->get());

    expect($queries)->toBe(4);
})->with([20, 200]);

it('ignores soft-deleted users and busts the cache on restore', function () {
    $viewer = dashboardViewer();
    $deleted = User::factory()->regular()->create();
    User::factory()->regular()->create();

    $deleted->delete();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(2)
        ->and(fetchDashboardStats($viewer)['users_by_role']['user'])->toBe(1);

    $deleted->restore();
    expect(fetchDashboardStats($viewer)['total_users'])->toBe(3);
});
