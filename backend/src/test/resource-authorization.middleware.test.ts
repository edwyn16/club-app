import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

type PermissionRequirement = {
    accessScope: {
        in: string[];
    };
    permission: {
        code: string;
    };
};

const platformPermissions: Record<string, string> = {
    CLUB_MANAGE_PROFILE: "Limited",
    ATTENDANCE_VIEW: "Full",
    MEDICAL_VIEW_FULL_RECORDS: "UNASSIGNED",
};

const prismaMock = mock.module("../database/prisma.js", {
    namedExports: {
        prisma: {
            userPlatformRole: {
                findFirst: async ({ where }: {
                    where: {
                        userId: string;
                        role: {
                            rolePermissions?: {
                                some: PermissionRequirement;
                            };
                        };
                    };
                }) => {
                    if (where.userId !== "platform-admin") {
                        return null;
                    }

                    const requirement =
                        where.role.rolePermissions?.some;

                    if (!requirement) {
                        return { id: "platform-role-1" };
                    }

                    const scope =
                        platformPermissions[requirement.permission.code];

                    if (
                        !scope ||
                        scope === "UNASSIGNED" ||
                        !requirement.accessScope.in.includes(scope)
                    ) {
                        return null;
                    }

                    return { id: "platform-role-1" };
                },
            },

            userClubRole: {
                findFirst: async ({ where }: {
                    where: {
                        userId: string;
                        clubId: string;
                        role: {
                            rolePermissions: {
                                some: PermissionRequirement;
                            };
                        };
                    };
                }) => {
                    const requirement =
                        where.role.rolePermissions.some;

                    if (
                        where.userId === "club-user" &&
                        where.clubId === "club-a" &&
                        requirement.permission.code === "CLUB_MANAGE_PROFILE" &&
                        requirement.accessScope.in.includes("Full")
                    ) {
                        return { id: "club-role-1" };
                    }

                    return null;
                },
            },
        },
    },
});

const { requireResourceAccess } = await import(
    "../middlewares/resource-authorization.middleware.js"
);

interface TestOptions {
    userId?: string;
    permission?: string;
    allowedScopes?: readonly string[];
    clubId?: string | null;
    resourceClubId?: string;
    satisfiesResourceScope?: boolean;
    resourceExists?: boolean;
}

const executeResourceAuthorization = async (
    options: TestOptions,
) => {
    const req = {
        authenticatedUser: options.userId
            ? { id: options.userId }
            : undefined,
    } as AuthenticatedRequest;

    let statusCode = 200;
    let nextCalled = false;
    let resolverCalls = 0;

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

    await requireResourceAccess({
        permission: options.permission ?? "CLUB_MANAGE_PROFILE",
        allowedScopes: options.allowedScopes ?? ["Full"],

        getClubId: () =>
            options.clubId === null
                ? undefined
                : options.clubId ?? "club-a",

        resolveResource: async () => {
            resolverCalls++;

            if (options.resourceExists === false) {
                return null;
            }

            return {
                clubId: options.resourceClubId ?? "club-a",
                satisfiesResourceScope:
                    options.satisfiesResourceScope ?? true,
            };
        },
    })(req, res, next);

    return {
        statusCode,
        nextCalled,
        resolverCalls,
    };
};

test("rejects unauthenticated resource requests", async () => {
    const result = await executeResourceAuthorization({});

    assert.equal(result.statusCode, 401);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies cross-club resource access", async () => {
    const result = await executeResourceAuthorization({
        userId: "club-user",
        resourceClubId: "club-b",
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies access when resource scope is not satisfied", async () => {
    const result = await executeResourceAuthorization({
        userId: "club-user",
        satisfiesResourceScope: false,
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("allows authorized club resource access", async () => {
    const result = await executeResourceAuthorization({
        userId: "club-user",
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
    assert.equal(result.resolverCalls, 1);
});

test("denies access when the user lacks the required permission", async () => {
    const result = await executeResourceAuthorization({
        userId: "unauthorized-user",
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies access when no valid permission scopes are configured", async () => {
    const result = await executeResourceAuthorization({
        userId: "club-user",
        allowedScopes: ["UNASSIGNED", "No"],
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("allows Platform Administrator with an accepted Limited permission", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
    assert.equal(result.resolverCalls, 1);
});

test("allows Platform Administrator with an approved Full permission", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        permission: "ATTENDANCE_VIEW",
        allowedScopes: ["Full"],
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
});

test("denies Platform Administrator when the assigned scope is incompatible", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Full"],
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies Platform Administrator access to revoked medical permissions", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        permission: "MEDICAL_VIEW_FULL_RECORDS",
        allowedScopes: ["Full"],
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies Platform Administrator access without club context", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
        clubId: null,
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies Platform Administrator access to nonexistent resources", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
        resourceExists: false,
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 1);
});

test("denies Platform Administrator access when resource club differs from requested club", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
        clubId: "club-a",
        resourceClubId: "club-b",
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("denies Platform Administrator when resource restrictions are not satisfied", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
        satisfiesResourceScope: false,
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
});

test("allows approved platform operations in another explicitly targeted club", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["Limited"],
        clubId: "club-b",
        resourceClubId: "club-b",
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.nextCalled, true);
});

test("denies Platform Administrator when only denied scopes are accepted", async () => {
    const result = await executeResourceAuthorization({
        userId: "platform-admin",
        allowedScopes: ["UNASSIGNED", "No"],
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test("denies club users targeting a club without an authorized role", async () => {
    const result = await executeResourceAuthorization({
        userId: "club-user",
        clubId: "club-b",
        resourceClubId: "club-b",
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
    assert.equal(result.resolverCalls, 0);
});

test.after(() => {
    prismaMock.restore();
});