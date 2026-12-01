import assert from "node:assert/strict";
import { test } from "node:test";

import { canChildAccessOwnData, type ChildAccessInput, } from "../services/child-authorization.service.js";

const baseInput: ChildAccessInput = {
    isPlatformAdmin: false,
    authenticatedUserId: "user-child-1",
    childUserId: "user-child-1",
    userClubId: "club-a",
    resourceClubId: "club-a",
};

test("allows a child to access their own data", () => {
    assert.equal(
        canChildAccessOwnData(baseInput),
        true,
    );
});

test("denies access to another child's data", () => {
    assert.equal(
        canChildAccessOwnData({
            ...baseInput,
            childUserId: "user-child-2",
        }),
        false,
    );
});

test("denies access when the child has no linked user account", () => {
    assert.equal(
        canChildAccessOwnData({
            ...baseInput,
            childUserId: null,
        }),
        false,
    );
});

test("denies cross-club access even when the child identity matches", () => {
    assert.equal(
        canChildAccessOwnData({
            ...baseInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("allows Platform Administrator access to another child's data", () => {
    assert.equal(
        canChildAccessOwnData({
            ...baseInput,
            isPlatformAdmin: true,
            childUserId: "user-child-2",
        }),
        true,
    );
});

test("allows Platform Administrator access across clubs", () => {
    assert.equal(
        canChildAccessOwnData({
            ...baseInput,
            isPlatformAdmin: true,
            resourceClubId: "club-b",
            childUserId: null,
        }),
        true,
    );
});