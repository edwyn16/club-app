export interface ChildAccessInput {
    isPlatformAdmin: boolean;
    authenticatedUserId: string;
    childUserId: string | null;
    userClubId: string;
    resourceClubId: string;
}

export const canChildAccessOwnData = (input: ChildAccessInput,): boolean => {
    //Platform Administrators have unrestricted access.
    if (input.isPlatformAdmin) {
        return true;
    }

    // Child records must belong to the same club as the authenticated user.
    if (input.userClubId !== input.resourceClubId) {
        return false;
    }

    // A child record without a linked user ID cannot be accessed through self-service authorization.
    if (!input.childUserId) {
        return false;
    }

    // A child may access only records that are linked to their own user ID.
    return input.authenticatedUserId === input.childUserId;
}