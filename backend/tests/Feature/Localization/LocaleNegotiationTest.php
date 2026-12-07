<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use function Pest\Laravel\postJson;

beforeEach(function () {
    Route::post('/api/_test/locale', fn (Request $request) => $request->validate([
        'email' => 'required|email',
    ]))->middleware('api');
});

it('responds in Arabic when Accept-Language is ar', function () {
    postJson('/api/_test/locale', [], ['Accept-Language' => 'ar'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'حقل البريد الإلكتروني مطلوب.');
});

it('matches regional Arabic variants and quality values', function (string $header) {
    postJson('/api/_test/locale', [], ['Accept-Language' => $header])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', __('validation.required', ['attribute' => 'البريد الإلكتروني'], 'ar'));
})->with([
    'ar-IQ,ar;q=0.9',
    'ar-IQ',
    'fr;q=1.0,ar;q=0.9,en;q=0.8',
]);

it('prefers English when it ranks higher than Arabic', function () {
    postJson('/api/_test/locale', [], ['Accept-Language' => 'en-US,en;q=0.9,ar;q=0.8'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'The email field is required.');
});

it('falls back to English for unsupported or missing languages', function (array $headers) {
    postJson('/api/_test/locale', [], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'The email field is required.');
})->with([
    'unsupported language' => [['Accept-Language' => 'fr']],
    'no header' => [[]],
]);
