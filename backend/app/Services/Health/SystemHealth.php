<?php

namespace App\Services\Health;

use App\Enums\ServiceStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Throwable;

class SystemHealth
{
    /**
     * @return array<string, ServiceStatus>
     */
    public function services(): array
    {
        return [
            'database' => ServiceStatus::fromBool($this->databaseIsUp()),
            'redis' => ServiceStatus::fromBool($this->redisIsUp()),
        ];
    }

    public function databaseIsUp(): bool
    {
        try {
            DB::connection()->select('select 1');

            return true;
        } catch (Throwable) {
            return false;
        }
    }

    public function redisIsUp(): bool
    {
        try {
            Redis::connection()->ping();

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
