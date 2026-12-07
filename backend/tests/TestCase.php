<?php

namespace Tests;

use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /**
     * Origin used for requests that should behave like the SPA (Sanctum stateful).
     */
    protected const SPA_ORIGIN = 'http://localhost';

    /**
     * Seed roles and permissions whenever a test refreshes the database.
     */
    protected bool $seed = true;

    protected string $seeder = RolesAndPermissionsSeeder::class;

    protected function setUp(): void
    {
        parent::setUp();

        config(['sanctum.stateful' => ['localhost']]);
    }

    /**
     * Send the following requests as the SPA would, so Sanctum starts a session.
     */
    public function fromSpa(): static
    {
        return $this->withHeaders([
            'Origin' => self::SPA_ORIGIN,
            'Referer' => self::SPA_ORIGIN.'/',
        ]);
    }
}
