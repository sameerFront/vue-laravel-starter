<?php

namespace App\Enums;

/**
 * Event names recorded in the "auth" activity log.
 */
enum AuthActivityEvent: string
{
    case Login = 'login';
    case Logout = 'logout';
    case LoginFailed = 'login_failed';
}
