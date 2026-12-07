<?php

namespace App\Http\Controllers\Api;

use App\Actions\Users\CreateUser;
use App\Actions\Users\DeleteUser;
use App\Actions\Users\UpdateUser;
use App\Http\Controllers\Controller;
use App\Http\Requests\Users\IndexUsersRequest;
use App\Http\Requests\Users\StoreUserRequest;
use App\Http\Requests\Users\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Queries\UserIndexQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class UserController extends Controller
{
    public function index(IndexUsersRequest $request, UserIndexQuery $query): AnonymousResourceCollection
    {
        /** @var array{search?: string|null, filter?: array{role?: string, verified?: bool}, sort?: string, per_page?: int|string} $params */
        $params = $request->validated();

        return UserResource::collection($query->handle($params));
    }

    public function store(StoreUserRequest $request, CreateUser $createUser): JsonResponse
    {
        /** @var array{name: string, email: string, password: string, role: string} $data */
        $data = $request->validated();

        return UserResource::make($createUser->handle($data)->load(UserResource::RELATIONS))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(User $user): UserResource
    {
        return UserResource::make($user->load(UserResource::RELATIONS));
    }

    public function update(UpdateUserRequest $request, User $user, UpdateUser $updateUser): UserResource
    {
        /** @var array{name: string, email: string, password?: string|null, role?: string} $data */
        $data = $request->validated();

        return UserResource::make($updateUser->handle($user, $data)->load(UserResource::RELATIONS));
    }

    public function destroy(User $user, DeleteUser $deleteUser): Response
    {
        $deleteUser->handle($user);

        return response()->noContent();
    }
}
