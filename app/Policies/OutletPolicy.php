<?php

namespace App\Policies;

use App\Models\Outlet;
use App\Models\User;

class OutletPolicy
{
    public function view(User $user, Outlet $outlet): bool
    {
        return $user->isSuperAdmin()
            || $user->outlets()->whereKey($outlet->id)->exists();
    }

    public function update(User $user, Outlet $outlet): bool
    {
        return $this->view($user, $outlet);
    }

    public function delete(User $user, Outlet $outlet): bool
    {
        return $this->view($user, $outlet);
    }
}
