<?php

namespace App\Http\Requests\Activity;

use App\Enums\ActivityLogName;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Query string for GET /api/activity. Authorization is handled by the route's
 * "can:activity.view" middleware, before validation runs.
 */
class IndexActivityRequest extends FormRequest
{
    public const DEFAULT_PER_PAGE = 15;

    public const MAX_PER_PAGE = 100;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'filter' => ['sometimes', 'array'],
            'filter.causer_id' => ['sometimes', 'integer', Rule::exists('users', 'id')],
            'filter.event' => ['sometimes', 'string', 'max:50'],
            'filter.log_name' => ['sometimes', Rule::enum(ActivityLogName::class)],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:'.self::MAX_PER_PAGE],
        ];
    }

    public function causerId(): ?int
    {
        return $this->filled('filter.causer_id') ? $this->integer('filter.causer_id') : null;
    }

    public function event(): ?string
    {
        return $this->filled('filter.event') ? $this->string('filter.event')->toString() : null;
    }

    public function logName(): ?ActivityLogName
    {
        return $this->enum('filter.log_name', ActivityLogName::class);
    }

    public function perPage(): int
    {
        return $this->integer('per_page', self::DEFAULT_PER_PAGE);
    }
}
