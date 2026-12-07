<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Session-based auth endpoints only work for requests Sanctum treats as coming
 * from the SPA (a stateful domain). Reject others with a clear error instead of
 * failing later with "session store not set".
 */
class EnsureStatefulRequest
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(
            $request->hasSession(),
            Response::HTTP_BAD_REQUEST,
            'This endpoint requires a stateful (SPA) request. Call /sanctum/csrf-cookie from a stateful domain first.',
        );

        return $next($request);
    }
}
