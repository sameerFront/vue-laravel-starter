<?php

namespace App\Http\Controllers\Api;

use App\Actions\Profile\DeleteAvatar;
use App\Actions\Profile\UpdateAvatar;
use App\Actions\Profile\UpdatePassword;
use App\Actions\Profile\UpdateProfile;
use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdateAvatarRequest;
use App\Http\Requests\Profile\UpdatePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;

class ProfileController extends Controller
{
    public function update(UpdateProfileRequest $request, UpdateProfile $updateProfile): UserResource
    {
        /** @var array{name: string, email: string} $data */
        $data = $request->validated();

        return UserResource::make($updateProfile->handle($this->user($request), $data));
    }

    public function updateAvatar(UpdateAvatarRequest $request, UpdateAvatar $updateAvatar): UserResource
    {
        /** @var UploadedFile $avatar */
        $avatar = $request->file('avatar');

        return UserResource::make($updateAvatar->handle($this->user($request), $avatar));
    }

    public function destroyAvatar(Request $request, DeleteAvatar $deleteAvatar): UserResource
    {
        return UserResource::make($deleteAvatar->handle($this->user($request)));
    }

    public function updatePassword(UpdatePasswordRequest $request, UpdatePassword $updatePassword): Response
    {
        $updatePassword->handle(
            $this->user($request),
            $request->string('password')->toString(),
        );

        return response()->noContent();
    }

    private function user(Request $request): User
    {
        /** @var User $user */
        $user = $request->user();

        return $user;
    }
}
