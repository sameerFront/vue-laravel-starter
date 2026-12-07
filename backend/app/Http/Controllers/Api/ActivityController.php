<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Activity\IndexActivityRequest;
use App\Http\Resources\ActivityResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Spatie\Activitylog\Models\Activity;

class ActivityController extends Controller
{
    /**
     * Paginated audit log, newest first.
     */
    public function __invoke(IndexActivityRequest $request): AnonymousResourceCollection
    {
        $activities = Activity::query()
            ->with(['causer', 'subject'])
            ->when($request->causerId(), fn (Builder $query, int $causerId) => $query
                ->where('causer_type', (new User)->getMorphClass())
                ->where('causer_id', $causerId))
            ->when($request->event(), fn (Builder $query, string $event) => $query->where('event', $event))
            ->when($request->logName(), fn (Builder $query, $logName) => $query->where('log_name', $logName->value))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return ActivityResource::collection($activities);
    }
}
