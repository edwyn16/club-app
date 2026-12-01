
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

test("requirePermission excludes unauthorized access scopes", async () => {
    let checkedScopes: string[] = [];

    const prismaMock = mock.module("../database/prisma.js", {
        namedExports: {
            prisma: {
                userPlatformRole: {
                    findFirst: async () => null,
                },
                userClubRole: {
                    findFirst: async (args: {
                        where: {
                            role: {
                                rolePermissions: {
                                    some: {
                                        accessScope: {
                                            in: string[];
                                        };
                                    };
                                };
                            };
                        };
                    }) => {
                        checkedScopes =
                            args.where.role.rolePermissions.some.accessScope.in;

                        return null;
                    },
                },
            },
        },
    });

    try {
        const { requirePermission } = await import(
            "../middlewares/authorization.middleware.js"
        );

        const req = {
            authenticatedUser: {
                id: "test-user-id",
                email: "test@example.com",
                firstName: "Test",
                lastName: "User",
            },
        } as AuthenticatedRequest;

        let statusCode = 200;
        let responseBody: unknown;
        let nextCalled = false;

        const res = {
            status(code: number) {
                statusCode = code;
                return this;
            },
            json(body: unknown) {
                responseBody = body;
                return this;
            },
        } as Response;

        const next: NextFunction = () => {
            nextCalled = true;
        };

        const middleware = requirePermission({
            permission: "CLUB_MANAGE_PROFILE",
            getClubId: () => "test-club-id",
            allowedScopes: ["Full", "UNASSIGNED", "No"],
        });

        await middleware(req, res, next);

        assert.deepEqual(checkedScopes, ["Full"]);
        assert.equal(statusCode, 403);
        assert.equal(nextCalled, false);

        assert.deepEqual(responseBody, {
            status: "error",
            message: "Insufficient permissions to access this resource.",
        });
    } finally {
        prismaMock.restore();
    }
});