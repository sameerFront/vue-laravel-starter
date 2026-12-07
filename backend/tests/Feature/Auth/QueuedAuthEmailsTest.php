<?php

use App\Models\User;
use App\Notifications\Auth\QueuedResetPassword;
use App\Notifications\Auth\QueuedVerifyEmail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\SendQueuedNotifications;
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
