<?php

use App\Enums\ServiceStatus;
use App\Services\Health\SystemHealth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

it('detects a reachable database', function () {
    expect(app(SystemHealth::class)->databaseIsUp())->toBeTrue();
});

it('detects an unreachable database', function () {
    DB::shouldReceive('connection->select')->andThrow(new RuntimeException('gone'));

    expect(app(SystemHealth::class)->databaseIsUp())->toBeFalse();
});

it('detects a reachable redis', function () {
    Redis::shouldReceive('connection->ping')->andReturn(true);

    expect(app(SystemHealth::class)->redisIsUp())->toBeTrue();
});

it('detects an unreachable redis', function () {
    Redis::shouldReceive('connection->ping')->andThrow(new RuntimeException('refused'));

    expect(app(SystemHealth::class)->redisIsUp())->toBeFalse();
});

it('maps checks to service statuses', function () {
    $health = Mockery::mock(SystemHealth::class)->makePartial();
    $health->shouldReceive('databaseIsUp')->andReturnTrue();
    $health->shouldReceive('redisIsUp')->andReturnFalse();

    expect($health->services())->toBe([
        'database' => ServiceStatus::Ok,
        'redis' => ServiceStatus::Down,
    ]);
});
