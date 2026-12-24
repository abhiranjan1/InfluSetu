import { ForbiddenException } from "@nestjs/common";
import type { AuthenticatedUser } from "../types/authenticated-user";

/**
 * Every query that touches Agency-owned data must go through here, so "no cross-client
 * data leakage" (PRD §Security) is enforced in one place instead of re-checked ad hoc
 * in every service method.
 */
export function assertAgencyScope(user: AuthenticatedUser, resourceAgencyId: string): void {
  if (user.role === "SUPER_ADMIN") {
    return; // Super Admin can cross tenants by design (support/ops).
  }

  if (!user.agencyId || user.agencyId !== resourceAgencyId) {
    throw new ForbiddenException("This resource does not belong to your agency.");
  }
}

/** Builds the Prisma `where` clause fragment every tenant-scoped query must include. */
export function agencyScopeWhere(user: AuthenticatedUser) {
  if (user.role === "SUPER_ADMIN") {
    return {};
  }
  return { agencyId: user.agencyId ?? "__no_agency__" };
}
