export type ResourceAccessContext = {
    userId: string;
    clubId: string;
    isPlatformAdmin: boolean;
};

export type ResourceAccessInput = {
    context: ResourceAccessContext;
    resourceClubId: string;
    hasRequiredPermission: boolean;
    satisfiesResourceScope: boolean;
};

export const canAccessResource = (input: ResourceAccessInput,): boolean => {
    const {
        context,
        resourceClubId,
        hasRequiredPermission,
        satisfiesResourceScope,
    } = input;

    // Deny access when the required permission is missing.
    if (!hasRequiredPermission) {
        return false;
    }

    // Verify that the resource belongs to the requested club.
    if (context.clubId !== resourceClubId) {
        return false;
    }

    // Enforce applicable resource scope restrictions.
    if (!satisfiesResourceScope) {
        return false;
    }

    // Access is granted only when all authorization checks pass.
    return true;
};