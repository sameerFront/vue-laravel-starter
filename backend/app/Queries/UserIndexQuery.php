<?php

namespace App\Queries;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Builds the paginated user listing from validated query parameters
 * (see App\Http\Requests\Users\IndexUsersRequest).
 */
class UserIndexQuery
{
    public const DEFAULT_SORT = '-created_at';

    public const DEFAULT_PER_PAGE = 15;

    public const MAX_PER_PAGE = 100;

    /**
     * Columns the listing can be sorted by.
     */
    public const SORTABLE = ['name', 'email', 'created_at'];

    /**
     * Allowed values for the `sort` parameter: each column, ascending or descending ("-" prefix).
     *
     * @return list<string>
     */
    public static function sortValues(): array
    {
        return [...self::SORTABLE, ...array_map(fn (string $column) => "-{$column}", self::SORTABLE)];
    }

    /**
     * @param  array{search?: string|null, filter?: array{role?: string, verified?: bool}, sort?: string, per_page?: int|string}  $params
     * @return LengthAwarePaginator<int, User>
     */
    public function handle(array $params): LengthAwarePaginator
    {
        $query = User::query()->with(UserResource::RELATIONS);

        $this->applySearch($query, $params['search'] ?? null);
        $this->applyFilters($query, $params['filter'] ?? []);
        $this->applySort($query, $params['sort'] ?? self::DEFAULT_SORT);

        return $query
            ->paginate((int) ($params['per_page'] ?? self::DEFAULT_PER_PAGE))
            ->withQueryString();
    }

    /**
     * @param  Builder<User>  $query
     */
    private function applySearch(Builder $query, ?string $search): void
    {
        $search = trim((string) $search);

        if ($search === '') {
            return;
        }

        $query->where(fn (Builder $query) => $query
            ->whereLike('name', "%{$search}%")
            ->orWhereLike('email', "%{$search}%"));
    }

    /**
     * @param  Builder<User>  $query
     * @param  array{role?: string, verified?: bool}  $filters
     */
    private function applyFilters(Builder $query, array $filters): void
    {
        if (isset($filters['role'])) {
            $role = $filters['role'];
            $query->whereHas('roles', fn (Builder $query) => $query->where('name', $role));
        }

        if (isset($filters['verified'])) {
            $filters['verified']
                ? $query->whereNotNull('email_verified_at')
                : $query->whereNull('email_verified_at');
        }
    }

    /**
     * @param  Builder<User>  $query
     */
    private function applySort(Builder $query, string $sort): void
    {
        $direction = str_starts_with($sort, '-') ? 'desc' : 'asc';

        $query
            ->orderBy(ltrim($sort, '-'), $direction)
            // Stable secondary order so pages don't shuffle rows with equal values.
            ->orderBy('id', $direction);
    }
}
