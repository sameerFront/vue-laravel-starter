<?php

namespace App\Enums;

/**
 * Activity log channels ("log_name" column of activity_log).
 */
enum ActivityLogName: string
{
    /** Sign-in, sign-out and failed sign-in attempts. */
    case Auth = 'auth';

    /** Changes to User models (created / updated / deleted). */
    case Users = 'users';
}
