export interface ParentChildAccessinput {
    isPlatformAdmin: boolean;
    parentUserId: string;
    childId: string;
    userClubId: string;
    resourceClubId: string;
    authorizedChildIds: readonly string[];
};

export const canParentAccessChild = (input: ParentChildAccessinput,): boolean => {
    // Platform administrators have unrestricted access.
    if (input.isPlatformAdmin) {
        return true;
    }

    // A parent cannot access a child from a different club.
    if (input.userClubId !== input.resourceClubId) {
        return false;
    }

    // The child must have an established relationship with the parent.
    return input.authorizedChildIds.includes(input.childId);
};