<?php

use App\Models\User;
use App\Notifications\Auth\QueuedResetPassword;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

use function Pest\Laravel\postJson;

beforeEach(function () {
    config(['app.frontend_url' => 'https://spa.test']);
});

it('emails a reset link that opens the SPA', function () {
    Notification::fake();
    $user = User::factory()->create(['email' => 'sara@example.com']);

    postJson('/api/forgot-password', ['email' => 'sara@example.com'])
        ->assertOk()
        ->assertJsonPath('message', __(Password::RESET_LINK_SENT));

    Notification::assertSentTo($user, QueuedResetPassword::class, function (QueuedResetPassword $notification) use ($user) {
        $url = $notification->toMail($user)->actionUrl;

        expect($url)->toStartWith('https://spa.test/reset-password?')
            ->and($url)->toContain('token='.$notification->token)
            ->and($url)->toContain('email=sara%40example.com');

        return true;
    });
});

it('answers the same way for unknown emails', function () {
    Notification::fake();

    postJson('/api/forgot-password', ['email' => 'nobody@example.com'])
        ->assertOk()
        ->assertJsonPath('message', __(Password::RESET_LINK_SENT));

    Notification::assertNothingSent();
});

it('validates the forgot-password email', function () {
    postJson('/api/forgot-password', ['email' => 'not-an-email'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('resets the password with a valid token', function () {
    Event::fake([PasswordReset::class]);
    $user = User::factory()->create(['email' => 'sara@example.com']);
    $oldRememberToken = $user->remember_token;
    $token = Password::broker()->createToken($user);

    postJson('/api/reset-password', [
        'token' => $token,
        'email' => 'sara@example.com',
        'password' => 'new-password-123',
        'password_confirmation' => 'new-password-123',
    ])
        ->assertOk()
        ->assertJsonPath('message', __(Password::PASSWORD_RESET));

    $user->refresh();
    expect(Hash::check('new-password-123', $user->password))->toBeTrue()
        ->and($user->remember_token)->not->toBe($oldRememberToken);
    Event::assertDispatched(PasswordReset::class);
});

it('rejects an invalid reset token', function () {
    $user = User::factory()->create(['email' => 'sara@example.com']);

    postJson('/api/reset-password', [
        'token' => 'invalid-token',
        'email' => 'sara@example.com',
        'password' => 'new-password-123',
        'password_confirmation' => 'new-password-123',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => __(Password::INVALID_TOKEN)]);

    expect(Hash::check('password', $user->fresh()->password))->toBeTrue();
});

it('validates the new password', function () {
    $user = User::factory()->create();

    postJson('/api/reset-password', [
        'token' => Password::broker()->createToken($user),
        'email' => $user->email,
        'password' => 'short',
        'password_confirmation' => 'different',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');
});

it('throttles reset requests', function () {
    foreach (range(1, 6) as $_) {
        postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertOk();
    }

    postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertTooManyRequests();
});

it('sends the reset email in Arabic when asked in Arabic', function () {
    Notification::fake();
    $user = User::factory()->create();

    postJson('/api/forgot-password', ['email' => $user->email], ['Accept-Language' => 'ar'])->assertOk();

    Notification::assertSentTo($user, QueuedResetPassword::class, function (QueuedResetPassword $notification) use ($user) {
        expect($notification->toMail($user)->subject)->toBe('إعادة تعيين كلمة المرور');

        return true;
    });
});
