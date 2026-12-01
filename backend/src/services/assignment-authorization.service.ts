
export type AssignmentScope =
    | "Own Class"
    | "Own Unit"
    | "Assigned Only"
    | "Full";

export interface AssignmentAccessInput {
    isPlatformAdmin: boolean;
    userClubId: string;
    resourceClubId: string;
    accessScope: AssignmentScope;

    assignedClassId: readonly string[];
    assignedUnitIds: readonly string[];

    resourceClassId?: string | null;
    resourceUnitId?: string | null;

    isDirectlyAssigned?: boolean;
}

export const canAccessAssignedResource = (input: AssignmentAccessInput,): boolean => {
    if (input.isPlatformAdmin) {
        return true;
    }

    // Resources must belong to the user's club.
    if (input.userClubId !== input.resourceClubId) {
        return false;
    }

    switch (input.accessScope) {
        case "Full":
            return true;

        case "Own Class":
            return Boolean(
                input.resourceClassId &&
                input.assignedClassId.includes(input.resourceClassId),
            );

        case "Own Unit":
            return Boolean(
                input.resourceUnitId &&
                input.assignedUnitIds.includes(input.resourceUnitId),
            );

        case "Assigned Only":
            return input.isDirectlyAssigned === true;

        default:
            return false;
    }
};
