<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as HttpStatus;

class EmailVerificationController extends Controller
{
    /**
     * Resend the verification email.
     */
    public function send(Request $request): JsonResponse|Response
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->noContent();
        }

        $user->sendEmailVerificationNotification();

        return response()->json(
            ['message' => __('A fresh verification link has been sent to your email address.')],
            HttpStatus::HTTP_ACCEPTED,
        );
    }

    /**
     * Mark the email as verified. The request checks that the signed {id}/{hash}
     * belong to the logged-in user (403 otherwise).
     */
    public function verify(EmailVerificationRequest $request): UserResource
    {
        $request->fulfill();

        return UserResource::make($request->user());
    }
}
