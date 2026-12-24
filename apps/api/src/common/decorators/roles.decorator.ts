import { SetMetadata } from "@nestjs/common";
import { Role } from "@influsetu/db";

export const ROLES_KEY = "roles";

/** Marks a controller/route as restricted to the given roles. Enforced by RolesGuard. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
