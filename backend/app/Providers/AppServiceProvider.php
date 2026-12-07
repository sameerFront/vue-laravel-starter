<?php

namespace App\Providers;

use App\Models\User;
use App\Services\DashboardStats;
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

        $this->bustDashboardStatsOnUserChanges();
    }

    /**
     * Keep the cached dashboard numbers fresh when the user base changes.
     */
    private function bustDashboardStatsOnUserChanges(): void
    {
        $forget = fn () => DashboardStats::forget();

        User::created($forget);
        User::deleted($forget);

        // "restored" only exists once User uses SoftDeletes.
        if (method_exists(User::class, 'restored')) {
            User::restored($forget);
        }
    }
}
