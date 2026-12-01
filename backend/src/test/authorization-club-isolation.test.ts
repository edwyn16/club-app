
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

test("requirePermission denies access to a different club", async () => {
    const userId = "test-user-id";
    const assignedClubId = "club-a";
    const requestedClubId = "club-b";

    let queriedClubId: string | undefined;

    const prismaMock = mock.module("../database/prisma.js", {
        namedExports: {
            prisma: {
                userPlatformRole: {
                    findFirst: async () => null,
                },
                userClubRole: {
                    findFirst: async (args: {
                        where: {
                            userId: string;
                            clubId: string;
                        };
                    }) => {
                        assert.equal(args.where.userId, userId);

                        queriedClubId = args.where.clubId;

                        // Simulate a role assignment that exists only in Club A.
                        return args.where.clubId === assignedClubId
                            ? { id: "club-a-role-id" }
                            : null;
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
                id: userId,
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
            getClubId: () => requestedClubId,
            allowedScopes: ["Full"],
        });

        await middleware(req, res, next);

        assert.equal(queriedClubId, requestedClubId);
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