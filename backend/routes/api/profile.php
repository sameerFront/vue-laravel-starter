<?php

use App\Http\Controllers\Api\ProfileController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')
    ->prefix('profile')
    ->name('profile.')
    ->controller(ProfileController::class)
    ->group(function () {
        Route::put('/', 'update')->name('update');
        Route::post('/avatar', 'updateAvatar')->name('avatar.update');
        Route::delete('/avatar', 'destroyAvatar')->name('avatar.destroy');
        Route::put('/password', 'updatePassword')->name('password.update');
    });
