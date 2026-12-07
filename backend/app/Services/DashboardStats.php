<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\MorphToMany;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use LogicException;

/**
 * Aggregated user statistics for the dashboard.
 *
 * The whole payload is computed with a handful of aggregate queries (the cost
 * does not grow with the number of users) and cached for a few minutes. The
 * cache is busted whenever a user is created, deleted or restored (see
 * AppServiceProvider), so the numbers are fresh after every change.
 */
class DashboardStats
{
    public const CACHE_KEY = 'dashboard:stats';

    public const CACHE_TTL = 300;

    /**
     * Number of days covered by the signups chart, today included.
     */
    public const SIGNUP_DAYS = 30;

    /**
     * @return array{
     *     total_users: int,
     *     new_this_week: int,
     *     new_last_week: int,
     *     new_users_change: float|null,
     *     users_by_role: array<string, int>,
     *     signups_per_day: list<array{date: string, count: int}>,
     *     generated_at: string,
     * }
     */
    public function get(): array
    {
        return Cache::remember(self::CACHE_KEY, self::CACHE_TTL, fn (): array => $this->compute());
    }

    public static function forget(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return array{
     *     total_users: int,
     *     new_this_week: int,
     *     new_last_week: int,
     *     new_users_change: float|null,
     *     users_by_role: array<string, int>,
     *     signups_per_day: list<array{date: string, count: int}>,
     *     generated_at: string,
     * }
     */
    private function compute(): array
    {
        $now = now();
        [$newThisWeek, $newLastWeek] = $this->weeklySignups($now);

        return [
            'total_users' => User::query()->count(),
            'new_this_week' => $newThisWeek,
            'new_last_week' => $newLastWeek,
            'new_users_change' => $this->percentageChange($newThisWeek, $newLastWeek),
            'users_by_role' => $this->usersByRole(),
            'signups_per_day' => $this->signupsPerDay($now),
            'generated_at' => $now->toIso8601String(),
        ];
    }

    /**
     * Signups in the last 7 days and in the 7 days before that, in one query.
     *
     * @return array{int, int}
     */
    private function weeklySignups(Carbon $now): array
    {
        $weekAgo = $now->copy()->subDays(7);
        $twoWeeksAgo = $now->copy()->subDays(14);

        $row = User::query()
            ->toBase()
            ->selectRaw('SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS this_week', [$weekAgo])
            ->selectRaw('SUM(CASE WHEN created_at < ? THEN 1 ELSE 0 END) AS last_week', [$weekAgo])
            ->where('created_at', '>=', $twoWeeksAgo)
            ->first();

        return [(int) ($row->this_week ?? 0), (int) ($row->last_week ?? 0)];
    }

    /**
     * Percentage change from $previous to $current, or null when there is no baseline.
     */
    private function percentageChange(int $current, int $previous): ?float
    {
        if ($previous === 0) {
            return null;
        }

        return round(($current - $previous) / $previous * 100, 1);
    }

    /**
     * User count for every application role (0 when a role has no users),
     * in one grouped query that joins through the User → roles relation. The
     * query starts from User so its global scopes (e.g. soft deletes) apply.
     *
     * @return array<string, int>
     */
    private function usersByRole(): array
    {
        $roles = (new User)->roles();

        // HasRoles declares BelongsToMany, but the relation is polymorphic.
        if (! $roles instanceof MorphToMany) {
            throw new LogicException('Expected User::roles() to be a MorphToMany relation.');
        }

        $rolesTable = $roles->getRelated()->getTable();
        $user = $roles->getParent();

        $counts = User::query()
            ->toBase()
            ->join($roles->getTable(), function (JoinClause $join) use ($roles, $user): void {
                $join->on($roles->getQualifiedForeignPivotKeyName(), '=', $user->getQualifiedKeyName())
                    ->where($roles->qualifyPivotColumn($roles->getMorphType()), '=', $roles->getMorphClass());
            })
            ->join($rolesTable, $roles->getQualifiedRelatedPivotKeyName(), '=', $roles->getRelated()->getQualifiedKeyName())
            ->selectRaw($rolesTable.'.name AS role, COUNT(DISTINCT '.$user->getQualifiedKeyName().') AS aggregate')
            ->groupBy($rolesTable.'.name')
            ->pluck('aggregate', 'role')
            ->all();

        $byRole = [];

        foreach (Role::cases() as $role) {
            $byRole[$role->value] = (int) ($counts[$role->value] ?? 0);
        }

        return $byRole;
    }

    /**
     * Signups per calendar day (app timezone) for the last SIGNUP_DAYS days,
     * oldest first and zero-filled. One grouped query; the gaps are filled in PHP.
     *
     * @return list<array{date: string, count: int}>
     */
    private function signupsPerDay(Carbon $now): array
    {
        $start = $now->copy()->startOfDay()->subDays(self::SIGNUP_DAYS - 1);

        $counts = User::query()
            ->toBase()
            ->selectRaw('DATE(created_at) AS day, COUNT(*) AS aggregate')
            ->where('created_at', '>=', $start)
            ->groupByRaw('DATE(created_at)')
            ->pluck('aggregate', 'day')
            ->all();

        $days = [];

        for ($i = 0; $i < self::SIGNUP_DAYS; $i++) {
            $date = $start->copy()->addDays($i)->toDateString();
            $days[] = ['date' => $date, 'count' => (int) ($counts[$date] ?? 0)];
        }

        return $days;
    }
}
