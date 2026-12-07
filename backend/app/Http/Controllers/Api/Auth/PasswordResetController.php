<?php

namespace App\Http\Controllers\Api\Auth;

use App\Actions\Auth\ResetUserPassword;
use App\Actions\Auth\SendPasswordResetLink;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;

class PasswordResetController extends Controller
{
    public function sendLink(ForgotPasswordRequest $request, SendPasswordResetLink $sendLink): JsonResponse
    {
        $sendLink->handle($request->string('email')->toString());

        return response()->json(['message' => __(Password::RESET_LINK_SENT)]);
    }

    public function reset(ResetPasswordRequest $request, ResetUserPassword $resetPassword): JsonResponse
    {
        /** @var array{token: string, email: string, password: string} $data */
        $data = $request->safe()->only(['token', 'email', 'password']);

        $resetPassword->handle($data);

        return response()->json(['message' => __(Password::PASSWORD_RESET)]);
    }
}
