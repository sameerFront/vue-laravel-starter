<?php

namespace App\Http\Requests\Users;

use App\Enums\Role;
use App\Queries\UserIndexQuery;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexUsersRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'filter' => ['sometimes', 'array:role,verified'],
            'filter.role' => ['sometimes', Rule::enum(Role::class)],
            'filter.verified' => ['sometimes', 'boolean'],
            'sort' => ['sometimes', Rule::in(UserIndexQuery::sortValues())],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:'.UserIndexQuery::MAX_PER_PAGE],
            'page' => ['sometimes', 'integer', 'min:1'],
        ];
    }

    /**
     * Query strings carry "true"/"false"; normalise them so the boolean rule accepts them.
     */
    protected function prepareForValidation(): void
    {
        $verified = $this->input('filter.verified');

        if (is_string($verified)) {
            $normalised = filter_var($verified, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

            if ($normalised !== null) {
                $this->merge(['filter' => [...(array) $this->input('filter'), 'verified' => $normalised]]);
            }
        }
    }
}
