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
    const { context, resourceClubId, hasRequiredPermission, satisfiesResourceScope } = input;
    
    // Check if the user is a platform admin
    if (context.isPlatformAdmin) {
        return true;
    }

    // Check if the user belongs to the same club as the resource
    if (context.clubId !== resourceClubId) {
        return false;
    }

    // Check if the user has the required permission
    if (!hasRequiredPermission) {
        return false;
    }

    // Check if the resource satisfies the scope
    if (!satisfiesResourceScope) {
        return false;
    }

    // If all checks pass, the user can access the resource
    return true;
};