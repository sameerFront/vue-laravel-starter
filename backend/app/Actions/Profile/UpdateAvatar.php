<?php

namespace App\Actions\Profile;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class UpdateAvatar
{
    public const DIRECTORY = 'avatars';

    public const DISK = 'public';

    /**
     * Store the uploaded image under a random name and replace the previous avatar.
     */
    public function handle(User $user, UploadedFile $file): User
    {
        $path = $file->store(self::DIRECTORY, self::DISK);

        if ($path === false) {
            throw new RuntimeException('The avatar could not be stored.');
        }

        $previous = $user->avatar_path;

        $user->avatar_path = $path;
        $user->save();

        // Only remove the old file once the new path is persisted.
        if ($previous !== null && $previous !== $path) {
            Storage::disk(self::DISK)->delete($previous);
        }

        return $user;
    }
}
