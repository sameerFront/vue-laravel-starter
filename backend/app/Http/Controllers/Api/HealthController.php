<?php

namespace App\Http\Controllers\Api;

use App\Enums\ServiceStatus;
use App\Http\Controllers\Controller;
use App\Services\Health\SystemHealth;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

class HealthController extends Controller
{
    public function __invoke(SystemHealth $health): JsonResponse
    {
        $services = $health->services();
        $healthy = ! in_array(ServiceStatus::Down, $services, true);

        return response()->json([
            'status' => ServiceStatus::fromBool($healthy),
            'services' => $services,
        ], $healthy ? Response::HTTP_OK : Response::HTTP_SERVICE_UNAVAILABLE);
    }
}
