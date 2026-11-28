<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('users-access');
    }

    public function view(User $user, User $target): bool
    {
        return $user->hasPermissionTo('users-access');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('users-create');
    }

    public function update(User $user, User $target): bool
    {
        return $user->hasPermissionTo('users-update');
    }

    public function delete(User $user, User $target): bool
    {
        return $user->hasPermissionTo('users-delete');
    }
}
