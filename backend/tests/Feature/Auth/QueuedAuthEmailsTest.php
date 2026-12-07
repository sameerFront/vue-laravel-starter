<?php

use App\Models\User;
use App\Notifications\Auth\QueuedResetPassword;
use App\Notifications\Auth\QueuedVerifyEmail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\ChannelManager;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    config(['app.frontend_url' => 'https://spa.test']);
});

it('queues auth emails and sends them only after the transaction commits', function (object $notification) {
    expect($notification)->toBeInstanceOf(ShouldQueue::class)
        ->and($notification->afterCommit)->toBeTrue();
})->with([
    'verify email' => fn () => new QueuedVerifyEmail,
    'reset password' => fn () => new QueuedResetPassword('token'),
]);

it('pushes the verification email to the queue on registration', function () {
    Queue::fake();

    $this->fromSpa()->postJson('/api/register', [
        'name' => 'Sara Ahmed',
        'email' => 'sara@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertCreated();

    Queue::assertPushed(
        SendQueuedNotifications::class,
        fn (SendQueuedNotifications $job) => $job->notification instanceof QueuedVerifyEmail,
    );
});

it('sends queued auth emails in the language of the request', function (string $endpoint, string $notification, string $subject) {
    Queue::fake();
    config(['mail.default' => 'array']);
    $user = User::factory()->unverified()->create();

    // forgot-password is for guests; resending the verification needs a session.
    $request = $endpoint === '/api/forgot-password' ? $this : $this->actingAs($user, 'web');
    $request->fromSpa()
        ->postJson($endpoint, ['email' => $user->email], ['Accept-Language' => 'ar'])
        ->assertSuccessful();

    $job = Queue::pushed(SendQueuedNotifications::class)
        ->first(fn (SendQueuedNotifications $job) => $job->notification instanceof $notification);

    expect($job?->notification->locale)->toBe('ar');

    // The worker runs with the default locale; the stored one must win.
    App::setLocale('en');
    $job->handle(app(ChannelManager::class));

    $sent = app('mailer')->getSymfonyTransport()->messages()->first()->getOriginalMessage();
    expect($sent->getSubject())->toBe($subject);
})->with([
    'verify email' => ['/api/email/verification-notification', QueuedVerifyEmail::class, 'تأكيد بريدك الإلكتروني'],
    'reset password' => ['/api/forgot-password', QueuedResetPassword::class, 'إعادة تعيين كلمة المرور'],
]);

it('pushes the reset email to the queue', function () {
    Queue::fake();
    $user = User::factory()->create();

    $this->fromSpa()->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

    Queue::assertPushed(
        SendQueuedNotifications::class,
        fn (SendQueuedNotifications $job) => $job->notification instanceof QueuedResetPassword,
    );
});

it('keeps the SPA links when the worker renders the emails', function () {
    $user = User::factory()->unverified()->create();

    $verify = (new QueuedVerifyEmail)->toMail($user);
    $reset = (new QueuedResetPassword('token'))->toMail($user);

    expect($verify->actionUrl)->toStartWith("https://spa.test/email/verify/{$user->id}/")
        ->and($reset->actionUrl)->toStartWith('https://spa.test/reset-password?token=token&email=');
});
