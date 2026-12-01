
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

test("requirePermission allows Platform Administrator access", async () => {
    let platformRoleChecks = 0;
    let clubRoleChecks = 0;

    const prismaMock = mock.module("../database/prisma.js", {
        namedExports: {
            prisma: {
                userPlatformRole: {
                    findFirst: async () => {
                        platformRoleChecks++;
                        return { id: "platform-role-id" };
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
                id: "test-platform-admin-id",
                email: "admin@example.com",
                firstName: "Platform",
                lastName: "Admin",
            },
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

        const next: NextFunction = () => {
            nextCalled = true;
        };

        const middleware = requirePermission({
            permission: "CLUB_MANAGE_PROFILE",
            allowedScopes: ["Full"],
        });

        await middleware(req, res, next);

        assert.equal(statusCode, 200);
        assert.equal(nextCalled, true);
        assert.equal(platformRoleChecks, 1);
        assert.equal(clubRoleChecks, 0);
    } finally {
        prismaMock.restore();
    }
});