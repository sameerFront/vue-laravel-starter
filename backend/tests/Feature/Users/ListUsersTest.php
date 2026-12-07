<?php

use App\Enums\Role;
use App\Models\User;
use App\Policies\UserPolicy;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create([
        'name' => 'Ada Admin',
        'email' => 'ada@example.com',
        'created_at' => now()->subDays(10),
    ]);
});

/**
 * GET /api/users as the given user (the admin by default).
 */
function listUsers(array $query = [], ?User $as = null)
{
    $test = test();

    return $test->actingAs($as ?? $test->admin, 'web')
        ->fromSpa()
        ->getJson('/api/users'.($query ? '?'.http_build_query($query) : ''));
}

/**
 * @return list<int>
 */
function listedIds($response): array
{
    return collect($response->json('data'))->pluck('id')->all();
}

describe('authorization', function () {
    it('rejects guests', function () {
        $this->fromSpa()->getJson('/api/users')->assertUnauthorized();
    });

    it('forbids users without the users.view permission', function () {
        listUsers(as: User::factory()->regular()->create())->assertForbidden();
    });

    it('allows admins and managers', function (string $state) {
        listUsers(as: User::factory()->{$state}()->create())->assertOk();
    })->with(['admin', 'manager']);

    it('resolves the user policy by convention', function () {
        expect(Gate::getPolicyFor(User::class))->toBeInstanceOf(UserPolicy::class);
    });
});

describe('response shape', function () {
    it('returns paginated user resources', function () {
        listUsers()
            ->assertOk()
            ->assertJsonStructure([
                'data' => [['id', 'name', 'email', 'email_verified_at', 'created_at', 'roles', 'permissions']],
                'links' => ['first', 'last', 'prev', 'next'],
                'meta' => ['current_page', 'from', 'last_page', 'per_page', 'to', 'total', 'path'],
            ])
            ->assertJsonPath('data.0.roles', [Role::Admin->value])
            ->assertJsonPath('meta.total', 1);
    });

    it('defaults to 15 per page', function () {
        User::factory()->count(20)->create();

        listUsers()
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 21)
            ->assertJsonPath('meta.last_page', 2);
    });

    it('honours per_page and page', function () {
        User::factory()->count(4)->create();

        listUsers(['per_page' => 2, 'page' => 3])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 3)
            ->assertJsonPath('meta.from', 5)
            ->assertJsonPath('meta.to', 5);
    });

    it('keeps the query string in pagination links', function () {
        User::factory()->count(2)->create();

        $next = listUsers(['per_page' => 1, 'sort' => 'name'])->json('links.next');

        expect($next)->toContain('sort=name')->toContain('per_page=1');
    });

    it('runs a constant number of queries regardless of page size', function () {
        $countQueries = function (int $users): int {
            User::query()->whereKeyNot($this->admin->id)->delete();
            User::factory()->count($users)->manager()->create();
            User::factory()->count($users)->regular()->create()
                ->each(fn (User $user) => $user->givePermissionTo('activity.view'));

            // Behave like a new request: drop guards (Sanctum's caches its user) and use a
            // fresh model, so the acting user's relations aren't already loaded.
            Auth::forgetGuards();
            $actingAs = $this->admin->fresh();

            DB::flushQueryLog();
            DB::enableQueryLog();
            listUsers(['per_page' => 100], $actingAs)->assertOk()->assertJsonCount(2 * $users + 1, 'data');
            DB::disableQueryLog();

            return count(DB::getQueryLog());
        };

        expect($countQueries(20))->toBe($countQueries(3));
    });
});

describe('search', function () {
    beforeEach(function () {
        $this->grace = User::factory()->create(['name' => 'Grace Hopper', 'email' => 'grace@navy.test']);
        $this->linus = User::factory()->create(['name' => 'Linus Torvalds', 'email' => 'linus@kernel.test']);
    });

    it('matches name or email case-insensitively', function (string $term, string $expected) {
        expect(listedIds(listUsers(['search' => $term])->assertOk()))->toBe([$this->{$expected}->id]);
    })->with([
        'name' => ['hopper', 'grace'],
        'name, other case' => ['LINUS', 'linus'],
        'email' => ['kernel.test', 'linus'],
        'email, other case' => ['NAVY', 'grace'],
    ]);

    it('ignores a blank search', function () {
        listUsers(['search' => ''])->assertOk()->assertJsonPath('meta.total', 3);
    });

    it('rejects a search longer than 100 characters', function () {
        listUsers(['search' => str_repeat('a', 101)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('search');
    });
});

describe('filters', function () {
    it('filters by role', function (Role $role) {
        $manager = User::factory()->manager()->create();
        $regular = User::factory()->regular()->create();

        $expected = match ($role) {
            Role::Admin => $this->admin->id,
            Role::Manager => $manager->id,
            Role::User => $regular->id,
        };

        expect(listedIds(listUsers(['filter' => ['role' => $role->value]])->assertOk()))->toBe([$expected]);
    })->with(Role::cases());

    it('filters by verification status', function (string $value, bool $verified) {
        $unverified = User::factory()->unverified()->create();

        expect(listedIds(listUsers(['filter' => ['verified' => $value]])->assertOk()))
            ->toBe([$verified ? $this->admin->id : $unverified->id]);
    })->with([
        'true' => ['true', true],
        '1' => ['1', true],
        'false' => ['false', false],
        '0' => ['0', false],
    ]);

    it('combines search and filters', function () {
        User::factory()->manager()->create(['name' => 'Ada Manager']);
        User::factory()->regular()->create(['name' => 'Ada User']);

        listUsers(['search' => 'ada', 'filter' => ['role' => 'manager']])
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Ada Manager');
    });

    it('rejects invalid filter values', function (array $filter, string $field) {
        listUsers(['filter' => $filter])
            ->assertUnprocessable()
            ->assertJsonValidationErrors($field);
    })->with([
        'unknown role' => [['role' => 'superuser'], 'filter.role'],
        'non-boolean verified' => [['verified' => 'maybe'], 'filter.verified'],
        'unknown filter' => [['status' => 'active'], 'filter'],
    ]);
});

describe('sorting', function () {
    beforeEach(function () {
        // The admin from the outer beforeEach is "Ada Admin", created 10 days ago.
        $this->users = collect([
            User::factory()->create(['name' => 'Carol', 'email' => 'zed@example.com', 'created_at' => now()->subDays(5)]),
            User::factory()->create(['name' => 'Bob', 'email' => 'bob@example.com', 'created_at' => now()->subDays(1)]),
            User::factory()->create(['name' => 'Dave', 'email' => 'mia@example.com', 'created_at' => now()->subDays(20)]),
        ])->push($this->admin);
    });

    it('sorts by each column in both directions', function (string $sort) {
        $column = ltrim($sort, '-');
        $expected = $this->users->sortBy(fn (User $user) => $user->{$column} instanceof DateTimeInterface
            ? $user->{$column}->getTimestamp()
            : $user->{$column}, descending: str_starts_with($sort, '-'))
            ->pluck('id')->values()->all();

        expect(listedIds(listUsers(['sort' => $sort])->assertOk()))->toBe($expected);
    })->with(['name', '-name', 'email', '-email', 'created_at', '-created_at']);

    it('sorts newest first by default', function () {
        $expected = $this->users->sortByDesc(fn (User $user) => $user->created_at?->getTimestamp())
            ->pluck('id')->values()->all();

        expect(listedIds(listUsers()->assertOk()))->toBe($expected);
    });

    it('breaks ties by id', function () {
        $timestamp = now()->subDays(30);
        $first = User::factory()->create(['created_at' => $timestamp]);
        $second = User::factory()->create(['created_at' => $timestamp]);

        $ids = listedIds(listUsers(['sort' => 'created_at'])->assertOk());

        expect(array_slice($ids, 0, 2))->toBe([$first->id, $second->id]);
    });

    it('rejects an unknown sort', function (string $sort) {
        listUsers(['sort' => $sort])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('sort');
    })->with(['password', '-id', '--name', 'name,email']);
});

describe('per_page validation', function () {
    it('rejects out-of-range values', function (mixed $perPage) {
        listUsers(['per_page' => $perPage])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');
    })->with([0, 101, 'abc']);

    it('accepts the maximum of 100', function () {
        listUsers(['per_page' => 100])->assertOk()->assertJsonPath('meta.per_page', 100);
    });
});
