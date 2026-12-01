import assert from "node:assert/strict";
import { test } from "node:test";

import { canAccessAssignedResource, type AssignmentAccessInput,} from "../services/assignment-authorization.service.js";

const baseInput: AssignmentAccessInput = {
    isPlatformAdmin: false,
    userClubId: "club-a",
    resourceClubId: "club-a",
    accessScope: "Own Class",
    assignedClassId: ["class-1"],
    assignedUnitIds: ["unit-1"],
};

test("Own Class allows an assigned class", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            resourceClassId: "class-1",
        }),
        true,
    );
});

test("Own Class denies an unassigned class", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            resourceClassId: "class-2",
        }),
        false,
    );
});

test("Own Class does not grant access through a unit assignment", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            resourceClassId: "class-2",
            resourceUnitId: "unit-1",
        }),
        false,
    );
});

test("Own Unit allows an assigned unit", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Own Unit",
            resourceUnitId: "unit-1",
        }),
        true,
    );
});

test("Own Unit denies an unassigned unit", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Own Unit",
            resourceUnitId: "unit-2",
        }),
        false,
    );
});

test("Own Unit does not grant access through a class assignment", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Own Unit",
            resourceClassId: "class-1",
            resourceUnitId: "unit-2",
        }),
        false,
    );
});

test("Assigned Only allows directly assigned resources", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Assigned Only",
            isDirectlyAssigned: true,
        }),
        true,
    );
});

test("Assigned Only denies resources without direct assignment", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Assigned Only",
            resourceClassId: "class-1",
            resourceUnitId: "unit-1",
            isDirectlyAssigned: false,
        }),
        false,
    );
});

test("Full allows resources within the authorized club", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Full",
            resourceClassId: "class-2",
            resourceUnitId: "unit-2",
        }),
        true,
    );
});

test("Full does not bypass club isolation", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            accessScope: "Full",
            resourceClubId: "club-b",
        }),
        false,
    );
});

test("denies access when no matching assignment exists", () => {
    assert.equal(
        canAccessAssignedResource(baseInput),
        false,
    );
});

test("Platform Administrator can access resources across clubs", () => {
    assert.equal(
        canAccessAssignedResource({
            ...baseInput,
            isPlatformAdmin: true,
            resourceClubId: "club-b",
            resourceClassId: "class-2",
        }),
        true,
    );
});