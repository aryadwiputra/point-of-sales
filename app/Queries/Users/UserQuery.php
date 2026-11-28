<?php

namespace App\Queries\Users;

use App\Models\User;
use Illuminate\Http\Request;

class UserQuery
{
    public function userPayload(User $user, array $roles, bool $avatarChanged): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'avatar_changed' => $avatarChanged,
            'roles' => array_values($roles),
        ];
    }

    public function outletAssignments(Request $request): array
    {
        $ids = collect($request->input('outlet_ids', []))->map(fn ($id) => (int) $id)->filter()->unique()->values();
        $default = (int) $request->input('default_outlet_id');

        return $ids->mapWithKeys(fn ($id) => [$id => ['is_default' => $id === $default]])->all();
    }
}
