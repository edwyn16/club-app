import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

const prismaMock = mock.module("../database/prisma.js", {
    namedExports: {
        prisma: {
            userPlatformRole: {
                findFirst: async ({ where }: {
                    where: { userId: string };
                }) => {
                    return where.userId === "platform-admin"
                        ? { id: "platform-role-1" }
                        : null;
                },
            },
            userClubRole: {
                findFirst: async ({ where }: {
                    where: {
                        userId: string;
                        clubId: string;
                        role: {
                            rolePermissions: {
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
                }) => {
                    const permission =
                        where.role.rolePermissions.some.permission.code;

                    const scopes =
                        where.role.rolePermissions.some.accessScope.in;

                    if (
                        where.userId === "club-user" &&
                        where.clubId === "club-a" &&
                        permission === "CLUB_MANAGE_PROFILE" &&
                        scopes.includes("Full")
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

const createResponse = () => {
    let statusCode = 200;
    let body: unknown;

    const res = {
        status(code: number) {
            statusCode = code;
            return this;
        },
        json(value: unknown) {
            body = value;
            return this;
        },
    } as Response;

    return {
        res,
        getStatus: () => statusCode,
        getBody: () => body,
    };
};

const createRequest = (userId?: string) => {
    return {
        authenticatedUser: userId
            ? { id: userId }
            : undefined,
    } as AuthenticatedRequest;
};

const createMiddleware = (resourceClubId: string, satisfiesResourceScope: boolean, allowedScopes: readonly string[] = ["Full"],) => {
    return requireResourceAccess({
        permission: "CLUB_MANAGE_PROFILE",
        allowedScopes,
        getClubId: () => "club-a",
        resolveResource: async () => ({
            clubId: resourceClubId,
            satisfiesResourceScope,
        }),
    });
};

test("rejects unauthenticated resource requests", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-a", true)(
        createRequest(),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(response.getStatus(), 401);
    assert.equal(nextCalled, false);
});

test("denies cross-club resource access", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-b", true)(
        createRequest("club-user"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(response.getStatus(), 403);
    assert.equal(nextCalled, false);
});

test("denies access when resource scope is not satisfied", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-a", false)(
        createRequest("club-user"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(response.getStatus(), 403);
    assert.equal(nextCalled, false);
});

test("allows authorized club resource access", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-a", true)(
        createRequest("club-user"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(nextCalled, true);
});

test("allows Platform Administrator access across clubs", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-b", false)(
        createRequest("platform-admin"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(nextCalled, true);
});

test("denies access when the user lacks the required permission", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-a", true)(
        createRequest("unauthorized-user"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(response.getStatus(), 403);
    assert.equal(nextCalled, false);
});

test("denies access when no valid permission scopes are configured", async () => {
    const response = createResponse();
    let nextCalled = false;

    await createMiddleware("club-a", true, ["UNASSIGNED", "No"])(
        createRequest("club-user"),
        response.res,
        (() => { nextCalled = true; }) as NextFunction,
    );

    assert.equal(response.getStatus(), 403);
    assert.equal(nextCalled, false);
});

prismaMock.restore();