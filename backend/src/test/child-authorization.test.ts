import assert from "node:assert/strict";
import { test } from "node:test";

import {
    canChildAccessOwnData,
    type ChildAccessInput,
} from "../services/child-authorization.service.js";

const baseInput: ChildAccessInput = {
    isPlatformAdmin: false,
    authenticatedUserId: "user-child-1",
    childUserId: "user-child-1",
    userClubId: "club-a",
    resourceClubId: "club-a",
};

const platformInput: ChildAccessInput = {
    ...baseInput,
    isPlatformAdmin: true,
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

test("Platform Administrator cannot bypass child ownership restrictions", () => {
    assert.equal(
        canChildAccessOwnData({
            ...platformInput,
            childUserId: "user-child-2",
        }),
        false,
    );
});

test("Platform Administrator cannot access child self-service records without a linked account", () => {
    assert.equal(
        canChildAccessOwnData({
            ...platformInput,
            childUserId: null,
        }),
        false,
    );
});

test("Platform Administrator cannot bypass club isolation when ownership matches", () => {
    assert.equal(
        canChildAccessOwnData({
            ...platformInput,
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("Platform Administrator cannot bypass club isolation and missing account restrictions", () => {
    assert.equal(
        canChildAccessOwnData({
            ...platformInput,
            resourceClubId: "club-b",
            childUserId: null,
        }),
        false,
    );
});

test("Platform Administrator cannot impersonate child ownership", () => {
    assert.equal(
        canChildAccessOwnData({
            ...platformInput,
            authenticatedUserId: "platform-admin",
        }),
        false,
    );
});

test("Platform Administrator flag does not invalidate otherwise matching ownership", () => {
    assert.equal(
        canChildAccessOwnData(platformInput),
        true,
    );
});