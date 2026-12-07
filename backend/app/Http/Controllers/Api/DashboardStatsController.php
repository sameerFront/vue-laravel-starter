<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DashboardStats;
use Illuminate\Http\JsonResponse;

class DashboardStatsController extends Controller
{
    /**
     * Cached user statistics for the dashboard.
     *
     * Zero fractions are preserved so `new_users_change` is always encoded as
     * a float (e.g. `100.0`), never flipping between int and float.
     */
    public function __invoke(DashboardStats $stats): JsonResponse
    {
        return response()->json(['data' => $stats->get()], options: JSON_PRESERVE_ZERO_FRACTION);
    }
}
