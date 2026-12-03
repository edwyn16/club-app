import assert from "node:assert/strict";
import { test } from "node:test";

import {
    canAccessResource,
    type ResourceAccessInput,
} from "../services/resource-authorization.service.js";

const baseInput: ResourceAccessInput = {
    context: {
        userId: "user-1",
        clubId: "club-a",
        isPlatformAdmin: false,
    },
    resourceClubId: "club-a",
    hasRequiredPermission: true,
    satisfiesResourceScope: true,
};

const platformInput: ResourceAccessInput = {
    ...baseInput,
    context: {
        ...baseInput.context,
        userId: "platform-admin",
        isPlatformAdmin: true,
    },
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

test("allows Platform Administrator when all authorization conditions are satisfied", () => {
    assert.equal(
        canAccessResource(platformInput),
        true,
    );
});

test("denies Platform Administrator when required permission is missing", () => {
    assert.equal(
        canAccessResource({
            ...platformInput,
            hasRequiredPermission: false,
        }),
        false,
    );
});

test("denies Platform Administrator when resource scope is not satisfied", () => {
    assert.equal(
        canAccessResource({
            ...platformInput,
            satisfiesResourceScope: false,
        }),
        false,
    );
});

test("denies Platform Administrator when resource club differs from authorized club", () => {
    assert.equal(
        canAccessResource({
            ...platformInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("denies Platform Administrator when all authorization conditions fail", () => {
    assert.equal(
        canAccessResource({
            ...platformInput,
            resourceClubId: "club-b",
            hasRequiredPermission: false,
            satisfiesResourceScope: false,
        }),
        false,
    );
});

test("allows Platform Administrator in another explicitly authorized club", () => {
    assert.equal(
        canAccessResource({
            ...platformInput,
            context: {
                ...platformInput.context,
                clubId: "club-b",
            },
            resourceClubId: "club-b",
        }),
        true,
    );
});