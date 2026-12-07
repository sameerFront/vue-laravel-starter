<?php

use App\Listeners\LogFailedLogin;
use App\Listeners\LogLogout;
use App\Listeners\LogSuccessfulLogin;
use App\Models\User;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Support\Facades\Event;
use Spatie\Activitylog\Models\Activity;

function authActivity(string $event): ?Activity
{
    return Activity::query()->where('log_name', 'auth')->where('event', $event)->latest('id')->first();
}

it('auto-discovers the auth activity listeners', function () {
    Event::fake();

    Event::assertListening(Login::class, LogSuccessfulLogin::class);
    Event::assertListening(Logout::class, LogLogout::class);
    Event::assertListening(Failed::class, LogFailedLogin::class);
});

it('logs a successful login with the user as causer', function () {
    $user = User::factory()->create();

    $this->fromSpa()
        ->withHeader('User-Agent', 'PestBrowser/1.0')
        ->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
        ->assertOk();

    $activity = authActivity('login');

    expect($activity)->not->toBeNull()
        ->and($activity->description)->toBe('login')
        ->and($activity->causer_type)->toBe($user->getMorphClass())
        ->and($activity->causer_id)->toBe($user->id)
        ->and($activity->getProperty('ip'))->toBe('127.0.0.1')
        ->and($activity->getProperty('user_agent'))->toBe('PestBrowser/1.0');
});

it('logs a failed login with the attempted email and no causer', function () {
    $user = User::factory()->create();

    $this->fromSpa()
        ->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong-password'])
        ->assertUnprocessable();

    $activity = authActivity('login_failed');

    expect($activity)->not->toBeNull()
        ->and($activity->causer_id)->toBeNull()
        ->and($activity->causer_type)->toBeNull()
        ->and($activity->getProperty('email'))->toBe($user->email)
        ->and($activity->getProperty('ip'))->toBe('127.0.0.1')
        ->and($activity->properties->toJson())->not->toContain('wrong-password');
});

it('logs a failed login for an unknown email', function () {
    $this->fromSpa()
        ->postJson('/api/login', ['email' => 'nobody@example.com', 'password' => 'secret'])
        ->assertUnprocessable();

    expect(authActivity('login_failed')?->getProperty('email'))->toBe('nobody@example.com');
});

it('logs a logout with the user as causer', function () {
    $user = User::factory()->create();

    $this->actingAs($user, 'web')->fromSpa()->postJson('/api/logout')->assertNoContent();

    $activity = authActivity('logout');

    expect($activity)->not->toBeNull()
        ->and($activity->causer_id)->toBe($user->id);
});

it('logs a login when a newly registered user is signed in', function () {
    $this->fromSpa()->postJson('/api/register', [
        'name' => 'New Person',
        'email' => 'new@example.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertCreated();

    $user = User::where('email', 'new@example.com')->sole();

    expect(authActivity('login')?->causer_id)->toBe($user->id);
});
