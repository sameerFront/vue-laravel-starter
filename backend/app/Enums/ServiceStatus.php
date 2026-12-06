<?php

namespace App\Enums;

enum ServiceStatus: string
{
    case Ok = 'ok';
    case Down = 'down';

    public static function fromBool(bool $healthy): self
    {
        return $healthy ? self::Ok : self::Down;
    }
}
