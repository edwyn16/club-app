import assert from "node:assert/strict";
import { test } from "node:test";

import { canParentAccessChild, type ParentChildAccessinput, } from "../services/parent-child-authorization.service.js";

const baseInput: ParentChildAccessinput = {
    isPlatformAdmin: false,
    parentUserId: "parent-1",
    childId: "child-1",
    userClubId: "club-a",
    resourceClubId: "club-a",
    authorizedChildIds: ["child-1", "child-2"],
};

test("allows a parent to access their own child", () => {
    assert.equal(canParentAccessChild(baseInput), true);
});

test("allows a parent to access another linked child", () => {
    assert.equal(
        canParentAccessChild({
            ...baseInput,
            childId: "child-2",
        }),
        true,
    );
});

test("denies access to an unrelated child", () => {
    assert.equal(
        canParentAccessChild({
            ...baseInput,
            childId: "child-3",
        }),
        false,
    );
});

test("denies access when no children are authorized", () => {
    assert.equal(
        canParentAccessChild({
            ...baseInput,
            authorizedChildIds: [],
        }),
        false,
    );
});

test("denies cross-club access even for a linked child", () => {
    assert.equal(
        canParentAccessChild({
            ...baseInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("allows Platform Administrator access across clubs", () => {
    assert.equal(
        canParentAccessChild({
            ...baseInput,
            isPlatformAdmin: true,
            resourceClubId: "club-b",
            childId: "child-3",
            authorizedChildIds: [],
        }),
        true,
    );
});