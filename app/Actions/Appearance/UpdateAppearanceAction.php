<?php

namespace App\Actions\Appearance;

use App\Models\User;
use App\Support\Appearance\Appearance;

class UpdateAppearanceAction
{
    /**
     * Persist the authenticated account's appearance preference.
     *
     * Ownership comes from the passed user, never from request input.
     */
    public function execute(User $user, array $attributes): User
    {
        $user->forceFill(Appearance::toColumns($attributes))->save();

        return $user->refresh();
    }
}
