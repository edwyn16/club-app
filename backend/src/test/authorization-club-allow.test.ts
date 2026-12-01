
import assert from "node:assert/strict";
import { mock, test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";

test("requirePermission allows a qualifying club role", async () => {
    const userId = "test-user-id";
    const clubId = "test-club-id";
    const permissionCode = "CLUB_MANAGE_PROFILE";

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
                    findFirst: async (args: {
                        where: {
                            userId: string;
                            clubId: string;
                            deletedAt: null;
                            role: {
                                scope: string;
                                isActive: boolean;
                                deletedAt: null;
                                rolePermissions: {
                                    some: {
                                        accessScope: { in: string[] };
                                        permission: {
                                            code: string;
                                            deletedAt: null;
                                        };
                                    };
                                };
                            };
                        };
                    }) => {
                        clubRoleChecks++;

                        assert.equal(args.where.userId, userId);
                        assert.equal(args.where.clubId, clubId);
                        assert.equal(args.where.deletedAt, null);
                        assert.equal(args.where.role.scope, "CLUB");
                        assert.equal(args.where.role.isActive, true);
                        assert.equal(args.where.role.deletedAt, null);

                        const permission =
                            args.where.role.rolePermissions.some;

                        assert.equal(
                            permission.permission.code,
                            permissionCode,
                        );

                        assert.deepEqual(
                            permission.accessScope.in,
                            ["Full"],
                        );

                        return { id: "test-club-role-id" };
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
            permission: permissionCode,
            getClubId: () => clubId,
            allowedScopes: ["Full"],
        });

        await middleware(req, res, next);

        assert.equal(statusCode, 200);
        assert.equal(nextCalled, true);
        assert.equal(platformRoleChecks, 1);
        assert.equal(clubRoleChecks, 1);
    } finally {
        prismaMock.restore();
    }
});

