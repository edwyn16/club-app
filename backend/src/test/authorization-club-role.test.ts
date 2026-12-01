
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

test("requirePermission denies access without a qualifying club role", async () => {
    let platformRoleChecks = 0;
    let clubRoleChecks = 0;

    const prismaMock = mock.module("../database/prisma.js", {
        namedExports: {
            prisma: {
                userPlatformRole: {
                    findFirst: async () => {
                        platformRoleChecks++;
                        return null;
                    },
                },
                userClubRole: {
                    findFirst: async () => {
                        clubRoleChecks++;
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
            allowedScopes: ["Full"],
        });

        await middleware(req, res, next);

        assert.equal(statusCode, 403);
        assert.deepEqual(responseBody, {
            status: "error",
            message: "Insufficient permissions to access this resource.",
        });

        assert.equal(platformRoleChecks, 1);
        assert.equal(clubRoleChecks, 1);
        assert.equal(nextCalled, false);
    } finally {
        prismaMock.restore();
    }
});