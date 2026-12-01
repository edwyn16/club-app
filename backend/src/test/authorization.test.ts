import assert from "node:assert/strict";
import { test } from "node:test";

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import { requirePermission } from "../middlewares/authorization.middleware.js"

test("requirePermission rejects unauthenticated requets", async () => {
    const req = {} as AuthenticatedRequest;

    let statusCode = 200;
    let responseBody: unknown;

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

    let nextCalled = false;

    const next: NextFunction = () => {
        nextCalled = true;
    };

    const middleware = requirePermission({
        permission: "CLUB_MANAGE_PROFILE",
        getClubId: () => "test-club-id",
        allowedScopes: ["Full"],
    });

    await middleware(req, res, next);

    assert.equal(statusCode, 401);
    assert.deepEqual(responseBody, {
        status: "error",
        message: "Authentication required.",
    });
    assert.equal(nextCalled, false);
});