import type { Request, Response, NextFunction } from "express";
import { prisma } from "../database/prisma.js";
import type { AuthenticatedRequest } from "./auth.middleware.js";
import { canAccessResource } from "../services/resource-authorization.service.js";

interface ResourceAuthorizationOptions {
    permission: string;
    allowedScopes: readonly string[];

    getClubId: (req: Request) => string | undefined;

    resolveResource: (req: AuthenticatedRequest,) => Promise<{
        clubId: string;
        satisfiesResourceScope: boolean;
    } | null>;
}

export const requireResourceAccess = (options: ResourceAuthorizationOptions,) => {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction,): Promise<void> => {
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

            // Resource authorization requires a valid club context.
            const clubId = options.getClubId(req);

            if (!clubId) {
                res.status(403).json({
                    status: "error",
                    message: "Club context is required",
                });
                return;
            }

            let hasRequiredPermission = false;

            if (platformAdmin) {
                // Verify the Platform Administrator's assigned permission.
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

                hasRequiredPermission = Boolean(platformAssignment);
            } else {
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

                hasRequiredPermission = Boolean(assignment);
            }

            // Deny access before resolving unauthorized resources.
            if (!hasRequiredPermission) {
                res.status(403).json({
                    status: "error",
                    message: "Insufficient permissions to access this resource.",
                });
                return;
            }

            // Resource details must be resolved from trusted server-side data.
            const resource = await options.resolveResource(req);

            if (!resource) {
                res.status(403).json({
                    status: "error",
                    message: "Resource access denied.",
                });
                return;
            }

            // Enforce resource authorization for all users.
            const authorized = canAccessResource({
                context: {
                    userId,
                    clubId,
                    isPlatformAdmin: Boolean(platformAdmin),
                },
                resourceClubId: resource.clubId,
                hasRequiredPermission,
                satisfiesResourceScope: resource.satisfiesResourceScope,
            });

            if (!authorized) {
                res.status(403).json({
                    status: "error",
                    message: "Resource access denied.",
                });
                return;
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};