
import assert from "node:assert/strict";
import { test } from "node:test";

import { canAccessResource } from "../services/resource-authorization.service.js";

const baseInput = {
    context: {
        userId: "user-1",
        clubId: "club-a",
        isPlatformAdmin: false,
    },
    resourceClubId: "club-a",
    hasRequiredPermission: true,
    satisfiesResourceScope: true,
};

test("allows access when all resource authorization conditions are satisfied", () => {
    assert.equal(canAccessResource(baseInput), true);
});

test("denies access to resources belonging to another club", () => {
    assert.equal(
        canAccessResource({
            ...baseInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("denies access when the required permission is missing", () => {
    assert.equal(
        canAccessResource({
            ...baseInput,
            hasRequiredPermission: false,
        }),
        false,
    );
});

test("denies access when resource scope restrictions are not satisfied", () => {
    assert.equal(
        canAccessResource({
            ...baseInput,
            satisfiesResourceScope: false,
        }),
        false,
    );
});

test("allows Platform Administrator access across clubs", () => {
    assert.equal(
        canAccessResource({
            ...baseInput,
            context: {
                ...baseInput.context,
                isPlatformAdmin: true,
            },
            resourceClubId: "club-b",
            hasRequiredPermission: false,
            satisfiesResourceScope: false,
        }),
        true,
    );
});
