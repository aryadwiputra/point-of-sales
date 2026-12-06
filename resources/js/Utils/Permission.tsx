import { canAny, isSuperAdmin } from "./authorization";

export default function hasAnyPermission(permissions, givenPermissions = null, auth = {}) {
    if (givenPermissions) {
        return (
            isSuperAdmin(auth) ||
            permissions.some((permission) => givenPermissions?.[permission] === true)
        );
    }

    return canAny(permissions, auth);
}
