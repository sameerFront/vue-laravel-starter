<?php

use App\Http\Controllers\Api\UserController;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/users', [UserController::class, 'index'])
        ->can('viewAny', User::class)
        ->name('users.index');

    Route::get('/users/{user}', [UserController::class, 'show'])
        ->can('view', 'user')
        ->name('users.show');
});
