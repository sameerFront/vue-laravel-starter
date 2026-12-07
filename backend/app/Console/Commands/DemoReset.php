<?php

namespace App\Console\Commands;

use App\Actions\Profile\UpdateAvatar;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Console\ConfirmableTrait;
use Illuminate\Console\View\TaskResult;
use Illuminate\Support\Facades\Storage;

/**
 * Puts the public demo back in its initial state: fresh database with the demo
 * data (DemoSeeder), empty cache, no uploaded avatars. Scheduled nightly.
 *
 * Guarded by config('app.demo') so it can never wipe a real installation.
 */
#[Signature('demo:reset {--force : Skip the confirmation prompt in production}')]
#[Description('Wipe the database and uploads and reseed the demo data (demo mode only)')]
class DemoReset extends Command
{
    use ConfirmableTrait;

    public function handle(): int
    {
        if (! config('app.demo')) {
            $this->components->error('Demo mode is off: set APP_DEMO=true to allow resetting this installation.');

            return self::FAILURE;
        }

        if (! $this->confirmToProceed()) {
            return self::FAILURE;
        }

        $steps = [
            'Rebuilding the database' => fn (): bool => $this->callSilently('migrate:fresh', [
                '--seed' => true,
                '--force' => true,
            ]) === self::SUCCESS,
            'Deleting uploaded avatars' => fn (): bool => Storage::disk(UpdateAvatar::DISK)
                ->deleteDirectory(UpdateAvatar::DIRECTORY),
            'Clearing the cache' => fn (): bool => $this->callSilently('cache:clear') === self::SUCCESS,
        ];

        foreach ($steps as $description => $step) {
            $succeeded = false;
            $this->components->task($description, function () use ($step, &$succeeded): int {
                $succeeded = $step();

                return ($succeeded ? TaskResult::Success : TaskResult::Failure)->value;
            });

            if (! $succeeded) {
                $this->components->error("Demo reset failed while: {$description}.");

                return self::FAILURE;
            }
        }

        $this->components->info(sprintf(
            'Demo data reset: %d users (%d deleted).',
            User::query()->count(),
            User::onlyTrashed()->count(),
        ));

        return self::SUCCESS;
    }
}
