<?php

namespace App\Providers;

use App\Support\FrontendUrl;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Auth emails link to the SPA, which then calls the API.
        ResetPassword::createUrlUsing(FrontendUrl::passwordReset(...));
        VerifyEmail::createUrlUsing(FrontendUrl::emailVerification(...));
    }
}
