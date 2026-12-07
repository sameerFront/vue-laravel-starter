<?php

use App\Console\Commands\DemoReset;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Public demo: back to the seeded state every night (a no-op unless APP_DEMO=true).
Schedule::command(DemoReset::class, ['--force'])
    ->dailyAt('03:00')
    ->when(fn (): bool => (bool) config('app.demo'))
    ->withoutOverlapping()
    ->onOneServer();
