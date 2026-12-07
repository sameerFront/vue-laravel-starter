<?php

use App\Http\Controllers\Api\UserController;
use App\Models\User;
use Illuminate\Support\Facades\Route;

// Policies run as middleware, before validation: "may you do this at all?"
// is a 403, while "is this particular payload allowed?" (e.g. which role a
// Manager may assign) is a 422 from the form request.
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/users', [UserController::class, 'index'])
        ->can('viewAny', User::class)
        ->name('users.index');

    Route::post('/users', [UserController::class, 'store'])
        ->can('create', User::class)
        ->name('users.store');

    Route::get('/users/{user}', [UserController::class, 'show'])
        ->can('view', 'user')
        ->name('users.show');

    Route::put('/users/{user}', [UserController::class, 'update'])
        ->can('update', 'user')
        ->name('users.update');

    Route::delete('/users/{user}', [UserController::class, 'destroy'])
        ->can('delete', 'user')
        ->name('users.destroy');
});
