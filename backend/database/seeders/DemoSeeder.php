<?php

namespace Database\Seeders;

use App\Enums\ActivityLogName;
use App\Enums\AuthActivityEvent;
use App\Enums\Role;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Random\Engine\Mt19937;
use Random\Randomizer;
use Spatie\Activitylog\Enums\ActivityEvent;
use Spatie\Activitylog\Support\Config as ActivitylogConfig;
use Spatie\Permission\Models\Role as RoleModel;
use Spatie\Permission\PermissionRegistrar;

/**
 * Fills a fresh database with a believable user base and ~60 days of history,
 * so the dashboard, the users table and the activity log have something to show.
 *
 * Everything is derived from a fixed random seed: the demo looks the same after
 * every reset (dates are relative to "now", so the history keeps moving along).
 *
 * Rows are written in bulk with explicit timestamps instead of through Eloquent
 * events, so the audit trail can be back-dated and seeding stays fast. The
 * activity rows mirror what the app itself records (see User::getActivitylogOptions
 * and AuthActivityLogger).
 *
 * Expects the roles and the DatabaseSeeder::DEMO_USERS accounts to exist.
 *
 * @phpstan-type UserPlan array{
 *     name: string, email: string, role: Role, created_at: CarbonImmutable,
 *     created_by: int|null, initial_name: string, initial_email: string,
 *     verified_at: CarbonImmutable|null, profile_change: array{at: CarbonImmutable, by: int|null}|null,
 *     deleted_at: CarbonImmutable|null, deleted_by: int, ip: string, user_agent: string,
 * }
 */
class DemoSeeder extends Seeder
{
    use WithoutModelEvents;

    public const SEED = 2026;

    /** Users created on top of the demo accounts. */
    public const USERS = 50;

    public const ADMINS = 3;

    public const MANAGERS = 8;

    public const UNVERIFIED = 8;

    public const DELETED = 4;

    /** How far back the history goes. */
    public const DAYS = 60;

    /** Arabic first names (Arabic script => ASCII transliteration for the email). */
    private const ARABIC_FIRST_NAMES = [
        'أحمد' => 'ahmed', 'محمد' => 'mohammed', 'خالد' => 'khaled', 'عمر' => 'omar',
        'يوسف' => 'youssef', 'علي' => 'ali', 'حسن' => 'hassan', 'طارق' => 'tariq',
        'كريم' => 'karim', 'زياد' => 'ziad', 'سامر' => 'samer', 'فيصل' => 'faisal',
        'فاطمة' => 'fatima', 'مريم' => 'maryam', 'نور' => 'nour', 'ليلى' => 'layla',
        'سارة' => 'sara', 'هدى' => 'huda', 'ريم' => 'reem', 'سلمى' => 'salma',
        'ياسمين' => 'yasmin', 'رنا' => 'rana', 'دانة' => 'dana', 'لينا' => 'lina',
    ];

    private const ARABIC_LAST_NAMES = [
        'العتيبي' => 'alotaibi', 'الحربي' => 'alharbi', 'القحطاني' => 'alqahtani',
        'الشمري' => 'alshammari', 'الزهراني' => 'alzahrani', 'المصري' => 'almasri',
        'الخطيب' => 'alkhatib', 'حداد' => 'haddad', 'النجار' => 'alnajjar',
        'السيد' => 'elsayed', 'منصور' => 'mansour', 'الأنصاري' => 'alansari',
        'الدوسري' => 'aldosari', 'خليل' => 'khalil', 'سليمان' => 'suleiman',
    ];

    private const ENGLISH_FIRST_NAMES = [
        'James', 'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Ethan', 'Sophia',
        'Lucas', 'Mia', 'Henry', 'Charlotte', 'Daniel', 'Grace', 'Samuel', 'Chloe',
        'Jack', 'Ella', 'Oliver', 'Amelia', 'Thomas', 'Hannah', 'Ryan', 'Lucy',
    ];

    private const ENGLISH_LAST_NAMES = [
        'Smith', 'Johnson', 'Brown', 'Taylor', 'Walker', 'Clarke', 'Wright',
        'Hughes', 'Turner', 'Bennett', 'Carter', 'Morgan', 'Parker', 'Hayes', 'Foster',
    ];

    private const USER_AGENTS = [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    ];

    /** Sign-in attempts with addresses that have no account. */
    private const UNKNOWN_EMAILS = ['test@example.com', 'admin@example.org', 'info@example.net'];

    /** Users who changed their name or email after signing up. */
    private const PROFILE_CHANGES = 10;

    /** Users who mistyped their password at least once. */
    private const MISTYPED_PASSWORDS = 9;

    private const CHUNK_SIZE = 500;

    private Randomizer $random;

    private CarbonImmutable $now;

    private string $userMorphClass;

    /** @var list<array<string, mixed>> */
    private array $activity = [];

    public function run(): void
    {
        $this->random = new Randomizer(new Mt19937(self::SEED));
        $this->now = now()->toImmutable()->startOfMinute();
        $this->userMorphClass = (new User)->getMorphClass();
        $this->activity = [];

        $staff = $this->backdateDemoAccounts();
        $plans = $this->planUsers($staff);

        $this->insertUsers($plans);

        /** @var array<string, int> $ids */
        $ids = User::withTrashed()->pluck('id', 'email')->all();

        $this->recordDemoAccountsCreation($staff['admin']);

        foreach ($plans as $plan) {
            $this->recordUserHistory($plan, $ids[$plan['email']]);
        }

        $this->recordSessions($plans, $ids);
        $this->recordFailedLogins($plans, $ids);
        $this->insertActivity();
    }

    /**
     * Make the demo accounts the founding team: they exist from day one, so
     * everything that follows can be attributed to them.
     *
     * @return array{admin: int, manager: int}
     */
    private function backdateDemoAccounts(): array
    {
        $founded = $this->foundedAt();

        User::query()
            ->whereIn('email', array_column(DatabaseSeeder::DEMO_USERS, 'email'))
            ->update(['created_at' => $founded, 'updated_at' => $founded, 'email_verified_at' => $founded]);

        $ids = User::query()
            ->whereIn('email', array_column(DatabaseSeeder::DEMO_USERS, 'email'))
            ->pluck('id', 'email');

        return [
            'admin' => (int) $ids[DatabaseSeeder::DEMO_USERS[0]['email']],
            'manager' => (int) $ids[DatabaseSeeder::DEMO_USERS[1]['email']],
        ];
    }

    /**
     * Decide who the demo users are and what happens to them, in a fixed order.
     *
     * @param  array{admin: int, manager: int}  $staff
     * @return list<UserPlan>
     */
    private function planUsers(array $staff): array
    {
        $roles = $this->random->shuffleArray([
            ...array_fill(0, self::ADMINS, Role::Admin),
            ...array_fill(0, self::MANAGERS, Role::Manager),
            ...array_fill(0, self::USERS - self::ADMINS - self::MANAGERS, Role::User),
        ]);

        $plans = [];

        foreach ($this->people() as $index => $person) {
            $role = $roles[$index];
            $createdAt = $this->signupDate();
            $isStaff = $role !== Role::User;

            $plans[] = [
                ...$person,
                'role' => $role,
                'created_at' => $createdAt,
                // Staff accounts are created by an admin, most others sign up themselves.
                'created_by' => $isStaff || $this->chance(0.2) ? $staff['admin'] : null,
                'initial_name' => $person['name'],
                'initial_email' => $person['email'],
                'verified_at' => $this->between($createdAt->addMinutes(2), min($createdAt->addHours(4), $this->now)),
                'profile_change' => null,
                'deleted_at' => null,
                'deleted_by' => $staff['admin'],
                'ip' => $this->ipAddress(),
                'user_agent' => $this->pick(self::USER_AGENTS),
            ];
        }

        // Some people never clicked the verification link (never staff).
        foreach ($this->pickIndexes($plans, self::UNVERIFIED, fn (array $plan) => $plan['role'] === Role::User) as $i) {
            $plans[$i]['verified_at'] = null;
        }

        // A few regular accounts were removed by an admin, a few days or more after signing up.
        $deletable = fn (array $plan) => $plan['role'] === Role::User
            && $plan['created_at']->lessThan($this->now->subDays(10));

        foreach ($this->pickIndexes($plans, self::DELETED, $deletable) as $i) {
            $plans[$i]['deleted_at'] = $this->between($plans[$i]['created_at']->addDays(3), $this->now->subHours(6));
        }

        // Some people fixed their name or email after signing up.
        $editable = fn (array $plan) => $plan['deleted_at'] === null
            && $plan['created_at']->lessThan($this->now->subDays(2));

        foreach ($this->pickIndexes($plans, self::PROFILE_CHANGES, $editable) as $n => $i) {
            $plan = $plans[$i];
            $plans[$i]['profile_change'] = [
                'at' => $this->between($plan['verified_at'] ?? $plan['created_at'], $this->now->subHour()),
                'by' => $n % 4 === 0 ? $staff['manager'] : null, // null: the user themselves
            ];

            if ($n % 3 === 0) {
                $plans[$i]['initial_email'] = str_replace('@example.com', '@example.net', $plan['email']);
            } else {
                $plans[$i]['initial_name'] = $this->earlierName($plan['name']);
            }
        }

        return $plans;
    }

    /**
     * Unique people, half with Arabic names (in Arabic script) and half with English ones.
     *
     * @return list<array{name: string, email: string}>
     */
    private function people(): array
    {
        $kinds = $this->random->shuffleArray([
            ...array_fill(0, intdiv(self::USERS, 2), 'arabic'),
            ...array_fill(0, self::USERS - intdiv(self::USERS, 2), 'english'),
        ]);

        $people = [];
        $taken = array_column(DatabaseSeeder::DEMO_USERS, 'email');

        foreach ($kinds as $kind) {
            do {
                if ($kind === 'arabic') {
                    $first = $this->pick(array_keys(self::ARABIC_FIRST_NAMES));
                    $last = $this->pick(array_keys(self::ARABIC_LAST_NAMES));
                    $email = self::ARABIC_FIRST_NAMES[$first].'.'.self::ARABIC_LAST_NAMES[$last].'@example.com';
                } else {
                    $first = $this->pick(self::ENGLISH_FIRST_NAMES);
                    $last = $this->pick(self::ENGLISH_LAST_NAMES);
                    $email = strtolower($first.'.'.$last).'@example.com';
                }
            } while (in_array($email, $taken, true));

            $taken[] = $email;
            $people[] = ['name' => $first.' '.$last, 'email' => $email];
        }

        return $people;
    }

    /**
     * @param  list<UserPlan>  $plans
     */
    private function insertUsers(array $plans): void
    {
        $password = Hash::make('password');

        $rows = array_map(fn (array $plan) => [
            'name' => $plan['name'],
            'email' => $plan['email'],
            'email_verified_at' => $plan['verified_at'],
            'password' => $password,
            'created_at' => $plan['created_at'],
            'updated_at' => max(array_filter([
                $plan['created_at'], $plan['verified_at'], $plan['profile_change']['at'] ?? null, $plan['deleted_at'],
            ])),
            'deleted_at' => $plan['deleted_at'],
        ], $plans);

        User::query()->insert($rows);

        $ids = User::withTrashed()->whereIn('email', array_column($plans, 'email'))->pluck('id', 'email');
        $roleIds = RoleModel::query()->pluck('id', 'name');

        DB::table(config('permission.table_names.model_has_roles'))->insert(array_map(fn (array $plan) => [
            'role_id' => $roleIds[$plan['role']->value],
            'model_type' => $this->userMorphClass,
            config('permission.column_names.model_morph_key') => $ids[$plan['email']],
        ], $plans));

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    /**
     * The "users" log entries for one demo user: created, verified, edited, deleted.
     *
     * @param  UserPlan  $plan
     */
    private function recordUserHistory(array $plan, int $id): void
    {
        $name = $plan['initial_name'];
        $email = $plan['initial_email'];

        $this->logUserEvent(ActivityEvent::Created, $id, $plan['created_by'], $plan['created_at'], [
            'attributes' => ['name' => $name, 'email' => $email, 'email_verified_at' => null],
        ]);

        if ($plan['verified_at'] !== null) {
            $this->logUserEvent(ActivityEvent::Updated, $id, $id, $plan['verified_at'], [
                'attributes' => ['email_verified_at' => $plan['verified_at']->toJSON()],
                'old' => ['email_verified_at' => null],
            ]);
        }

        if ($plan['profile_change'] !== null) {
            $field = $plan['name'] !== $name ? 'name' : 'email';

            $this->logUserEvent(ActivityEvent::Updated, $id, $plan['profile_change']['by'] ?? $id, $plan['profile_change']['at'], [
                'attributes' => [$field => $plan[$field]],
                'old' => [$field => $field === 'name' ? $name : $email],
            ]);
        }

        if ($plan['deleted_at'] !== null) {
            $this->logUserEvent(ActivityEvent::Deleted, $id, $plan['deleted_by'], $plan['deleted_at'], [
                'old' => [
                    'name' => $plan['name'],
                    'email' => $plan['email'],
                    'email_verified_at' => $plan['verified_at']?->toJSON(),
                ],
            ]);
        }
    }

    /**
     * The demo accounts were created by the admin (the admin account itself by the installer).
     */
    private function recordDemoAccountsCreation(int $adminId): void
    {
        $accounts = User::query()
            ->whereIn('email', array_column(DatabaseSeeder::DEMO_USERS, 'email'))
            ->orderBy('id')
            ->get(['id', 'name', 'email', 'email_verified_at', 'created_at']);

        foreach ($accounts as $account) {
            $this->logUserEvent(ActivityEvent::Created, $account->id, $account->id === $adminId ? null : $adminId, $account->created_at?->toImmutable() ?? $this->now, [
                'attributes' => [
                    'name' => $account->name,
                    'email' => $account->email,
                    'email_verified_at' => $account->email_verified_at?->toJSON(),
                ],
            ]);
        }
    }

    /**
     * Sign-ins (and most sign-outs) between joining and now, or until deleted.
     * Staff use the app more often than regular users.
     *
     * @param  list<UserPlan>  $plans
     * @param  array<string, int>  $ids
     */
    private function recordSessions(array $plans, array $ids): void
    {
        $founded = $this->foundedAt();
        $people = array_map(fn (array $plan) => [
            'id' => $ids[$plan['email']], 'role' => $plan['role'], 'from' => $plan['verified_at'] ?? $plan['created_at'],
            'until' => $plan['deleted_at'] ?? $this->now, 'ip' => $plan['ip'], 'user_agent' => $plan['user_agent'],
        ], $plans);

        foreach (DatabaseSeeder::DEMO_USERS as $demo) {
            $people[] = [
                'id' => $ids[$demo['email']], 'role' => $demo['role'], 'from' => $founded, 'until' => $this->now,
                'ip' => $this->ipAddress(), 'user_agent' => $this->pick(self::USER_AGENTS),
            ];
        }

        foreach ($people as $person) {
            [$min, $max] = match ($person['role']) {
                Role::Admin => [8, 14],
                Role::Manager => [5, 10],
                Role::User => [1, 5],
            };
            $days = max(1, $person['from']->diffInDays($person['until']));
            $sessions = min($this->random->getInt($min, $max), (int) ceil($days));
            $context = ['ip' => $person['ip'], 'user_agent' => $person['user_agent']];

            for ($i = 0; $i < $sessions; $i++) {
                $loginAt = $this->between($person['from'], $person['until']->subMinutes(5));
                $this->logAuthEvent(AuthActivityEvent::Login, $person['id'], $loginAt, $context);

                $logoutAt = $loginAt->addMinutes($this->random->getInt(5, 180));

                if ($this->chance(0.65) && $logoutAt->lessThan($person['until'])) {
                    $this->logAuthEvent(AuthActivityEvent::Logout, $person['id'], $logoutAt, $context);
                }
            }
        }
    }

    /**
     * Mistyped passwords (usually followed by a successful attempt) and a few
     * attempts with addresses that have no account.
     *
     * @param  list<UserPlan>  $plans
     * @param  array<string, int>  $ids
     */
    private function recordFailedLogins(array $plans, array $ids): void
    {
        $active = fn (array $plan) => $plan['deleted_at'] === null
            && $plan['created_at']->lessThan($this->now->subDay());

        foreach ($this->pickIndexes($plans, self::MISTYPED_PASSWORDS, $active) as $i) {
            $plan = $plans[$i];
            $at = $this->between($plan['created_at']->addHour(), $this->now->subMinutes(10));
            $context = ['ip' => $plan['ip'], 'user_agent' => $plan['user_agent']];

            $this->logAuthEvent(AuthActivityEvent::LoginFailed, null, $at, [...$context, 'email' => $plan['email']]);

            if ($this->chance(0.75)) {
                $this->logAuthEvent(AuthActivityEvent::Login, $ids[$plan['email']], $at->addMinutes($this->random->getInt(1, 4)), $context);
            }
        }

        foreach (self::UNKNOWN_EMAILS as $email) {
            $this->logAuthEvent(AuthActivityEvent::LoginFailed, null, $this->between($this->now->subDays(self::DAYS - 1), $this->now), [
                'ip' => $this->ipAddress(),
                'user_agent' => $this->pick(self::USER_AGENTS),
                'email' => $email,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $changes
     */
    private function logUserEvent(ActivityEvent $event, int $subjectId, ?int $causerId, CarbonImmutable $at, array $changes): void
    {
        $this->activity[] = [
            'log_name' => ActivityLogName::Users->value,
            'description' => $event->value,
            'subject_type' => $this->userMorphClass,
            'subject_id' => $subjectId,
            'event' => $event->value,
            'causer_type' => $causerId === null ? null : $this->userMorphClass,
            'causer_id' => $causerId,
            'attribute_changes' => json_encode($changes, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            'properties' => null,
            'created_at' => $at,
            'updated_at' => $at,
        ];
    }

    /**
     * @param  array<string, string>  $properties
     */
    private function logAuthEvent(AuthActivityEvent $event, ?int $causerId, CarbonImmutable $at, array $properties): void
    {
        $this->activity[] = [
            'log_name' => ActivityLogName::Auth->value,
            'description' => $event->value,
            'subject_type' => null,
            'subject_id' => null,
            'event' => $event->value,
            'causer_type' => $causerId === null ? null : $this->userMorphClass,
            'causer_id' => $causerId,
            'attribute_changes' => null,
            'properties' => json_encode($properties, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            'created_at' => $at,
            'updated_at' => $at,
        ];
    }

    /**
     * Write the collected entries oldest first, so ids follow the timeline.
     */
    private function insertActivity(): void
    {
        usort($this->activity, fn (array $a, array $b) => $a['created_at'] <=> $b['created_at']);

        $model = ActivitylogConfig::activityModel();

        foreach (array_chunk($this->activity, self::CHUNK_SIZE) as $chunk) {
            $model::query()->insert($chunk);
        }

        $this->activity = [];
    }

    /**
     * When the demo accounts were created: the first day of the history.
     */
    private function foundedAt(): CarbonImmutable
    {
        return $this->now->subDays(self::DAYS - 1)->setTime(9, 0);
    }

    /**
     * A signup time within the last DAYS days. The density grows linearly
     * towards today, so the signups chart shows a steadily growing app.
     */
    private function signupDate(): CarbonImmutable
    {
        $minutes = (self::DAYS - 1) * 24 * 60;
        $ago = (int) ($minutes * (1 - sqrt($this->random->nextFloat())));

        return $this->now->subMinutes(max(30, $ago));
    }

    /**
     * A name as it might have been typed at signup, before the user fixed it.
     */
    private function earlierName(string $name): string
    {
        [$first, $last] = explode(' ', $name, 2);

        // Arabic names were first typed in Latin letters, English ones without the last name.
        return isset(self::ARABIC_FIRST_NAMES[$first], self::ARABIC_LAST_NAMES[$last])
            ? ucfirst(self::ARABIC_FIRST_NAMES[$first]).' '.ucfirst(self::ARABIC_LAST_NAMES[$last])
            : $first;
    }

    /**
     * Pick $count distinct indexes of $items matching $filter, in a deterministic way.
     *
     * @param  list<UserPlan>  $items
     * @param  callable(UserPlan): bool  $filter
     * @return list<int>
     */
    private function pickIndexes(array $items, int $count, callable $filter): array
    {
        $candidates = array_keys(array_filter($items, $filter));

        return array_slice($this->random->shuffleArray($candidates), 0, $count);
    }

    private function between(CarbonImmutable $from, CarbonImmutable $until): CarbonImmutable
    {
        $span = max(0, (int) $from->diffInMinutes($until));

        return $from->addMinutes($this->random->getInt(0, $span));
    }

    private function chance(float $probability): bool
    {
        return $this->random->nextFloat() < $probability;
    }

    /**
     * @template T
     *
     * @param  array<array-key, T>  $items
     * @return T
     */
    private function pick(array $items): mixed
    {
        return $items[$this->random->pickArrayKeys($items, 1)[0]];
    }

    /**
     * An address from the IPv4 documentation ranges (RFC 5737), never a real one.
     */
    private function ipAddress(): string
    {
        return $this->pick(['192.0.2', '198.51.100', '203.0.113']).'.'.$this->random->getInt(1, 254);
    }
}
