<?php

namespace App\Actions\Profile;

use App\Models\User;
use Illuminate\Support\Facades\Storage;

class DeleteAvatar
{
    public function handle(User $user): User
    {
        $path = $user->avatar_path;

        if ($path === null) {
            return $user;
        }

        $user->avatar_path = null;
        $user->save();

        Storage::disk(UpdateAvatar::DISK)->delete($path);

        return $user;
    }
}
