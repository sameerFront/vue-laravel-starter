<?php

use App\Http\Controllers\Api\HealthController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->name('health');

// One file per feature (routes/api/*.php) keeps route changes in parallel
// branches from conflicting. Files are loaded in alphabetical order.
foreach (glob(__DIR__.'/api/*.php') ?: [] as $routes) {
    require $routes;
}
