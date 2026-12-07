<?php

use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;

function demoResetEvent(): Event
{
    $events = collect(app(Schedule::class)->events())
        ->filter(fn (Event $event) => str_contains((string) $event->command, 'demo:reset'));

    expect($events)->toHaveCount(1);

    return $events->first();
}

it('schedules the demo reset every night at 03:00', function () {
    $event = demoResetEvent();

    expect($event->expression)->toBe('0 3 * * *')
        ->and($event->command)->toContain('--force')
        ->and($event->withoutOverlapping)->toBeTrue()
        ->and($event->onOneServer)->toBeTrue();
});

it('only runs the scheduled reset in demo mode', function (bool $demo) {
    config(['app.demo' => $demo]);

    expect(demoResetEvent()->filtersPass(app()))->toBe($demo);
})->with([true, false]);
