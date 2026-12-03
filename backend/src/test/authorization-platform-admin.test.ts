import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

const platformPermissions: Record<string, string> = {
    PLATFORM_MANAGE_SETTINGS: "Full",
    PLATFORM_MANAGE_SUBSCRIPTION: "Full",
    CLUB_MANAGE_PROFILE: "Limited",
    SAFETY_MANAGE_GDPR_REQUESTS: "Limited",
    AUDIT_VIEW_LOGS: "Limited",
    AUDIT_VIEW_LOGIN_LOGS: "Limited",
    MEDICAL_VIEW_FULL_RECORDS: "UNASSIGNED",
    FINANCE_MANAGE: "UNASSIGNED",
    MEMBERS_MANAGE_RECORDS: "UNASSIGNED",
};

type PlatformRoleQuery = {
    where: {
        userId: string;
        role: {
            rolePermissions?: {
                some: {
                    accessScope: {
                        in: string[];
                    };
                    permission: {
                        code: string;
                    };
                };
            };
        };
    };
};

let platformRoleChecks = 0;
let clubRoleChecks = 0;

const prismaMock = mock.module("../database/prisma.js", {
    namedExports: {
        prisma: {
            userPlatformRole: {
                findFirst: async ({ where }: PlatformRoleQuery) => {
                    platformRoleChecks++;

                    if (where.userId !== "platform-admin") {
                        return null;
                    }

                    const requirement =
                        where.role.rolePermissions?.some;

                    if (!requirement) {
                        return { id: "platform-role-id" };
                    }

                    const assignedScope =
                        platformPermissions[requirement.permission.code];

                    if (
                        !assignedScope ||
                        assignedScope === "UNASSIGNED" ||
                        !requirement.accessScope.in.includes(assignedScope)
                    ) {
                        return null;
                    }

                    return { id: "platform-role-id" };
                },
            },
            userClubRole: {
                findFirst: async () => {
                    clubRoleChecks++;
                    return { id: "club-role-id" };
                },
            },
        },
    },
});

const { requirePermission } = await import(
    "../middlewares/authorization.middleware.js"
);

const executeAuthorization = async (
    permission: string,
    allowedScopes: readonly string[],
    userId: string | null = "platform-admin",
) => {
    platformRoleChecks = 0;
    clubRoleChecks = 0;

    const req = {
        authenticatedUser: userId
            ? {
                id: userId,
                email: "admin@example.com",
                firstName: "Platform",
                lastName: "Admin",
            }
            : undefined,
    } as AuthenticatedRequest;

    let statusCode = 200;
    let nextCalled = false;

    const res = {
        status(code: number) {
            statusCode = code;
            return this;
        },
        json() {
            return this;
        },
    } as Response;

    const next: NextFunction = (error?: unknown) => {
        if (error) {
            throw error;
        }

        nextCalled = true;
    };

    await requirePermission({
        permission,
        allowedScopes,
        getClubId: () => "club-a",
    })(req, res, next);

    return {
        statusCode,
        nextCalled,
        platformRoleChecks,
        clubRoleChecks,
    };
};

test("allows Platform Administrator with an approved Full permission", async () => {
    const result = await executeAuthorization(
        "PLATFORM_MANAGE_SETTINGS",
        ["Full"],
    );

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
    assert.equal(result.platformRoleChecks, 2);
    assert.equal(result.clubRoleChecks, 0);
});

test("allows Platform Administrator with an accepted Limited permission", async () => {
    const result = await executeAuthorization(
        "CLUB_MANAGE_PROFILE",
        ["Limited"],
    );

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
});

test("denies Limited permission when Full scope is required", async () => {
    const result = await executeAuthorization(
        "CLUB_MANAGE_PROFILE",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies Full permission when only Limited scope is accepted", async () => {
    const result = await executeAuthorization(
        "PLATFORM_MANAGE_SETTINGS",
        ["Limited"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies Platform Administrator access to full medical records", async () => {
    const result = await executeAuthorization(
        "MEDICAL_VIEW_FULL_RECORDS",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies Platform Administrator access to club financial management", async () => {
    const result = await executeAuthorization(
        "FINANCE_MANAGE",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies permissions that have no assignment", async () => {
    const result = await executeAuthorization(
        "CURRICULUM_SUBMIT_REQUIREMENTS",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies UNASSIGNED and No access scopes", async () => {
    const result = await executeAuthorization(
        "MEDICAL_VIEW_FULL_RECORDS",
        ["UNASSIGNED", "No"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.platformRoleChecks, 0);
});

test("denies access when no scopes are accepted", async () => {
    const result = await executeAuthorization(
        "PLATFORM_MANAGE_SETTINGS",
        [],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("allows Limited audit access when explicitly accepted", async () => {
    const result = await executeAuthorization(
        "AUDIT_VIEW_LOGS",
        ["Limited"],
    );

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
});

test("denies Full audit access when only Limited access is assigned", async () => {
    const result = await executeAuthorization(
        "AUDIT_VIEW_LOGS",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("does not fall back to club permissions when platform authorization fails", async () => {
    const result = await executeAuthorization(
        "MEMBERS_MANAGE_RECORDS",
        ["Full"],
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.clubRoleChecks, 0);
});

test("rejects unauthenticated Platform Administrator requests", async () => {
    const result = await executeAuthorization(
        "PLATFORM_MANAGE_SETTINGS",
        ["Full"],
        null,
    );

    assert.equal(result.statusCode, 401);
    assert.equal(result.nextCalled, false);
    assert.equal(result.platformRoleChecks, 0);
});

test.after(() => {
    prismaMock.restore();
});
