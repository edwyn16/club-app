
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../database/prisma.js";
import type { AuthenticatedRequest } from "./auth.middleware.js";

interface AuthorizationOptions {
    permission: string;
    getClubId?: (req: Request) => string | undefined;
    allowedScopes: readonly string[];
}

export const requirePermission = (options: AuthorizationOptions) => {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
        try {
            const userId = req.authenticatedUser?.id;

            if (!userId) {
                res.status(401).json({
                    status: "error",
                    message: "Authentication required.",
                });
                return;
            }

            // Exclude denied permission scopes.
            const validScopes = options.allowedScopes.filter(
                (scope) => scope !== "UNASSIGNED" && scope !== "No",
            );

            // Deny access if no valid permission scopes are configured.
            if (validScopes.length === 0) {
                res.status(403).json({
                    status: "error",
                    message: "Insufficient permissions to access this resource.",
                });
                return;
            }

            // Identify an active Platform Administrator.
            const platformAdmin = await prisma.userPlatformRole.findFirst({
                where: {
                    userId,
                    deletedAt: null,
                    role: {
                        code: "PLATFORM_ADMIN",
                        scope: "PLATFORM",
                        isActive: true,
                        deletedAt: null,
                    },
                },
                select: { id: true },
            });

            // Platform Administrators must satisfy the approved Permission Matrix.
            if (platformAdmin) {
                const platformAssignment = await prisma.userPlatformRole.findFirst({
                    where: {
                        userId,
                        deletedAt: null,
                        role: {
                            code: "PLATFORM_ADMIN",
                            scope: "PLATFORM",
                            isActive: true,
                            deletedAt: null,
                            rolePermissions: {
                                some: {
                                    accessScope: {
                                        in: validScopes,
                                    },
                                    permission: {
                                        code: options.permission,
                                        deletedAt: null,
                                    },
                                },
                            },
                        },
                    },
                    select: { id: true },
                });

                if (!platformAssignment) {
                    res.status(403).json({
                        status: "error",
                        message: "Insufficient permissions to access this resource.",
                    });
                    return;
                }

                next();
                return;
            }

            // Club authorization requires a valid club context.
            const clubId = options.getClubId?.(req);

            if (!clubId) {
                res.status(403).json({
                    status: "error",
                    message: "Club context is required",
                });
                return;
            }

            // Verify the user's permission within the requested club.
            const assignment = await prisma.userClubRole.findFirst({
                where: {
                    userId,
                    clubId,
                    deletedAt: null,
                    role: {
                        scope: "CLUB",
                        isActive: true,
                        deletedAt: null,
                        rolePermissions: {
                            some: {
                                accessScope: {
                                    in: validScopes,
                                },
                                permission: {
                                    code: options.permission,
                                    deletedAt: null,
                                },
                            },
                        },
                    },
                },
                select: { id: true },
            });

            if (!assignment) {
                res.status(403).json({
                    status: "error",
                    message: "Insufficient permissions to access this resource.",
                });
                return;
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};