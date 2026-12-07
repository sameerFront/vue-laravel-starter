<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Users\IndexUsersRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Queries\UserIndexQuery;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserController extends Controller
{
    public function index(IndexUsersRequest $request, UserIndexQuery $query): AnonymousResourceCollection
    {
        /** @var array{search?: string|null, filter?: array{role?: string, verified?: bool}, sort?: string, per_page?: int|string} $params */
        $params = $request->validated();

        return UserResource::collection($query->handle($params));
    }

    public function show(User $user): UserResource
    {
        return UserResource::make($user->load(UserResource::RELATIONS));
    }
}
