import { usePage } from "@inertiajs/react";
import type { PageProps } from "@inertiajs/core";

type AuthState = NonNullable<PageProps["auth"]>;

export function resolveAuthorizationState(auth: AuthState = {}) {
    return {
        permissions: auth?.permissions ?? {},
        super: auth?.super === true,
    };
}

export function isSuperAdmin(auth: AuthState = {}) {
    return resolveAuthorizationState(auth).super;
}

export function can(permission: string, auth: AuthState = {}) {
    const state = resolveAuthorizationState(auth);

    return state.super || !!state.permissions?.[permission];
}

export function canAny(permissions: string[] = [], auth: AuthState = {}) {
    if (!Array.isArray(permissions) || permissions.length === 0) {
        return false;
    }

    return permissions.some((permission) => can(permission, auth));
}

export function canAll(permissions: string[] = [], auth: AuthState = {}) {
    if (!Array.isArray(permissions) || permissions.length === 0) {
        return false;
    }

    return permissions.every((permission) => can(permission, auth));
}

export function useAuthorization() {
    const { auth } = usePage().props;

    return {
        auth,
        can: (permission) => can(permission, auth),
        canAny: (permissions) => canAny(permissions, auth),
        canAll: (permissions) => canAll(permissions, auth),
        isSuperAdmin: () => isSuperAdmin(auth),
    };
}
