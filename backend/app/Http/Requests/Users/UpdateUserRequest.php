<?php

namespace App\Http\Requests\Users;

use App\Enums\Role;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Authorization (users.update, Admins only by Admins) is handled by the
 * route's policy middleware.
 */
class UpdateUserRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var User $actor */
        $actor = $this->user();

        /** @var User $target */
        $target = $this->route('user');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($target),
            ],
            'password' => ['nullable', 'string', 'confirmed', Password::defaults()],
            'role' => [
                'sometimes',
                'required',
                'string',
                Rule::enum(Role::class)->only(Role::assignableBy($actor)),
                // Demoting the last Admin would lock everyone out of administration.
                function (string $attribute, mixed $value, Closure $fail) use ($target): void {
                    if ($value !== Role::Admin->value && $target->isLastAdmin()) {
                        $fail(__('The last administrator cannot be demoted.'));
                    }
                },
            ],
        ];
    }
}
