import assert from "node:assert/strict";
import { test } from "node:test";

import {
    canParentAccessChild,
    type ParentChildAccessinput,
} from "../services/parent-child-authorization.service.js";

const baseInput: ParentChildAccessinput = {
    isPlatformAdmin: false,
    parentUserId: "parent-1",
    childId: "child-1",
    userClubId: "club-a",
    resourceClubId: "club-a",
    authorizedChildIds: ["child-1", "child-2"],
};

const platformInput: ParentChildAccessinput = {
    ...baseInput,
    isPlatformAdmin: true,
};

test("allows a parent to access their own child", () => {
    assert.equal(
        canParentAccessChild(baseInput),
        true,
    );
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

test("Platform Administrator cannot access an unrelated child", () => {
    assert.equal(
        canParentAccessChild({
            ...platformInput,
            childId: "child-3",
        }),
        false,
    );
});

test("Platform Administrator cannot bypass missing family relationships", () => {
    assert.equal(
        canParentAccessChild({
            ...platformInput,
            authorizedChildIds: [],
        }),
        false,
    );
});

test("Platform Administrator cannot bypass club isolation for linked children", () => {
    assert.equal(
        canParentAccessChild({
            ...platformInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("Platform Administrator cannot access unrelated children across clubs", () => {
    assert.equal(
        canParentAccessChild({
            ...platformInput,
            resourceClubId: "club-b",
            childId: "child-3",
            authorizedChildIds: [],
        }),
        false,
    );
});

test("Platform Administrator flag does not invalidate an otherwise authorized family relationship", () => {
    assert.equal(
        canParentAccessChild(platformInput),
        true,
    );
});