<?php

use App\Services\Health\SystemHealth;

use function Pest\Laravel\getJson;
use function Pest\Laravel\mock;

it('reports ok when every service is up', function () {
    mock(SystemHealth::class)->makePartial()
        ->shouldReceive('redisIsUp')->andReturnTrue();

    getJson('/api/health')
        ->assertOk()
        ->assertExactJson([
            'status' => 'ok',
            'services' => ['database' => 'ok', 'redis' => 'ok'],
        ]);
});

it('returns 503 when a service is down', function () {
    mock(SystemHealth::class)->makePartial()
        ->shouldReceive('redisIsUp')->andReturnFalse();

    getJson('/api/health')
        ->assertServiceUnavailable()
        ->assertJsonPath('status', 'down')
        ->assertJsonPath('services.database', 'ok')
        ->assertJsonPath('services.redis', 'down');
});

it('is public', function () {
    mock(SystemHealth::class)->makePartial()
        ->shouldReceive('redisIsUp')->andReturnTrue();

    getJson('/api/health')->assertOk();
    expect(auth()->check())->toBeFalse();
});
