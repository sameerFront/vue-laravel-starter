<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
});

it('uploads an avatar and returns its public URL', function () {
    $user = User::factory()->regular()->create();

    $response = $this->actingAs($user, 'web')->fromSpa()
        ->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->image('me.jpg', 200, 200)])
        ->assertOk();

    $path = $user->fresh()->avatar_path;

    expect($path)->toStartWith('avatars/')->not->toContain('me.jpg');
    Storage::disk('public')->assertExists($path);
    $response->assertJsonPath('data.avatar_url', Storage::disk('public')->url($path));
});

it('replaces the previous avatar and deletes its file', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->image('first.png')])
        ->assertOk();
    $first = $user->fresh()->avatar_path;

    $this->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->image('second.webp')])
        ->assertOk();
    $second = $user->fresh()->avatar_path;

    expect($second)->not->toBe($first);
    Storage::disk('public')->assertMissing($first);
    Storage::disk('public')->assertExists($second);
});

it('rejects invalid avatar uploads', function (Closure $file) {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->postJson('/api/profile/avatar', ['avatar' => $file()])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('avatar');

    expect($user->fresh()->avatar_path)->toBeNull();
    expect(Storage::disk('public')->allFiles())->toBeEmpty();
})->with([
    'missing' => [fn () => null],
    'not an image' => [fn () => UploadedFile::fake()->create('doc.pdf', 10, 'application/pdf')],
    'unsupported image type' => [fn () => UploadedFile::fake()->image('anim.gif')],
    'too large' => [fn () => UploadedFile::fake()->image('big.jpg')->size(2049)],
    'too wide' => [fn () => UploadedFile::fake()->image('wide.png', 4001, 10)],
]);

it('deletes the avatar file and clears the URL', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->postJson('/api/profile/avatar', ['avatar' => UploadedFile::fake()->image('me.jpg')])
        ->assertOk();
    $path = $user->fresh()->avatar_path;

    $this->deleteJson('/api/profile/avatar')
        ->assertOk()
        ->assertJsonPath('data.avatar_url', null);

    expect($user->fresh()->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing($path);
});

it('succeeds when deleting a non-existent avatar', function () {
    $user = User::factory()->regular()->create();

    $this->actingAs($user, 'web')->fromSpa()
        ->deleteJson('/api/profile/avatar')
        ->assertOk()
        ->assertJsonPath('data.avatar_url', null);
});
