<?php

use App\Enums\Permission;
use App\Http\Controllers\Api\DashboardStatsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'can:'.Permission::DashboardView->value])->group(function () {
    Route::get('/dashboard/stats', DashboardStatsController::class)->name('dashboard.stats');
});
