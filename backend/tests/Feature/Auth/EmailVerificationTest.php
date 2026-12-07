<?php

use App\Models\User;
use App\Notifications\Auth\QueuedVerifyEmail;
use App\Support\FrontendUrl;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

beforeEach(function () {
    config(['app.frontend_url' => 'https://spa.test']);
});

/**
 * Turns the SPA link from the email into the API call the SPA makes.
 */
function apiVerificationPath(User $user): string
{
    $spaUrl = FrontendUrl::emailVerification($user);

    return '/api/'.Str::after($spaUrl, 'https://spa.test/');
}

it('sends a verification email on registration', function () {
    Notification::fake();

    $this->fromSpa()->postJson('/api/register', [
        'name' => 'Sara',
        'email' => 'sara@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertCreated()->assertJsonPath('data.email_verified_at', null);

    Notification::assertSentTo(User::firstWhere('email', 'sara@example.com'), QueuedVerifyEmail::class);
});

it('links verification emails to the SPA', function () {
    $user = User::factory()->unverified()->create();

    $url = FrontendUrl::emailVerification($user);

    expect($url)->toStartWith("https://spa.test/email/verify/{$user->id}/".sha1($user->email).'?')
        ->and($url)->toContain('expires=')
        ->and($url)->toContain('signature=');
});

it('verifies the email from the signed link', function () {
    Event::fake([Verified::class]);
    $user = User::factory()->unverified()->create();

    $this->actingAs($user, 'web')->fromSpa()->getJson(apiVerificationPath($user))
        ->assertOk()
        ->assertJsonPath('data.id', $user->id);

    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
    Event::assertDispatched(Verified::class);
});

it('rejects a tampered signature', function () {
    $user = User::factory()->unverified()->create();
    $path = preg_replace('/signature=[^&]+/', 'signature=tampered', apiVerificationPath($user));

    $this->actingAs($user, 'web')->fromSpa()->getJson($path)->assertForbidden();

    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('rejects an expired link', function () {
    $user = User::factory()->unverified()->create();
    $path = apiVerificationPath($user);

    $this->travel(61)->minutes();

    $this->actingAs($user, 'web')->fromSpa()->getJson($path)->assertForbidden();
});

it('rejects a link that belongs to another user', function () {
    $owner = User::factory()->unverified()->create();
    $intruder = User::factory()->unverified()->create();

    $this->actingAs($intruder, 'web')->fromSpa()->getJson(apiVerificationPath($owner))->assertForbidden();

    expect($owner->fresh()->hasVerifiedEmail())->toBeFalse()
        ->and($intruder->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('requires login to verify', function () {
    $user = User::factory()->unverified()->create();

    $this->fromSpa()->getJson(apiVerificationPath($user))->assertUnauthorized();
});

it('resends the verification email', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    $this->actingAs($user, 'web')->fromSpa()->postJson('/api/email/verification-notification')
        ->assertAccepted();

    Notification::assertSentTo($user, QueuedVerifyEmail::class);
});

it('does not resend to verified users', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->actingAs($user, 'web')->fromSpa()->postJson('/api/email/verification-notification')
        ->assertNoContent();

    Notification::assertNothingSent();
});

it('gates verified-only routes on a verified email', function (bool $verified, int $status) {
    Route::middleware(['api', 'auth:sanctum', 'verified'])
        ->get('/api/_test/verified-only', fn () => ['ok' => true]);

    $user = $verified ? User::factory()->create() : User::factory()->unverified()->create();

    $this->actingAs($user, 'web')
        ->fromSpa()
        ->getJson('/api/_test/verified-only')
        ->assertStatus($status);
})->with([
    'unverified' => [false, 403],
    'verified' => [true, 200],
]);

it('sends the verification email in Arabic when asked in Arabic', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    $this->actingAs($user, 'web')
        ->fromSpa()
        ->postJson('/api/email/verification-notification', [], ['Accept-Language' => 'ar'])
        ->assertAccepted()
        ->assertJsonPath('message', 'تم إرسال رابط تأكيد جديد إلى بريدك الإلكتروني.');

    Notification::assertSentTo($user, QueuedVerifyEmail::class, function (QueuedVerifyEmail $notification) use ($user) {
        expect($notification->toMail($user)->subject)->toBe('تأكيد بريدك الإلكتروني');

        return true;
    });
});
