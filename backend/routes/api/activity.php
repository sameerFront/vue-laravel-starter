<?php

use App\Enums\Permission;
use App\Http\Controllers\Api\ActivityController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'can:'.Permission::ActivityView->value])->group(function () {
    Route::get('/activity', ActivityController::class)->name('activity.index');
});
