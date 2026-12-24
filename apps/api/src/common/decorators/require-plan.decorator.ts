import { SetMetadata } from "@nestjs/common";

export const PLAN_TIER_RANK = {
  FREE: 0,
  CREATOR: 1,
  BRAND: 1,
  AGENCY_STARTER: 2,
  AGENCY_PROFESSIONAL: 3,
  ENTERPRISE: 4,
} as const;

export type PlanTier = keyof typeof PLAN_TIER_RANK;

export const REQUIRE_PLAN_KEY = "requirePlan";

/**
 * Marks an endpoint as needing at least the given plan tier. Paired with PlanGuard.
 * Usage: @RequirePlan("AGENCY_PROFESSIONAL")
 */
export const RequirePlan = (minPlan: PlanTier) => SetMetadata(REQUIRE_PLAN_KEY, minPlan);

/** Pure comparison so it can be unit-tested without spinning up Nest or Prisma. */
export function meetsPlan(current: PlanTier, required: PlanTier): boolean {
  return PLAN_TIER_RANK[current] >= PLAN_TIER_RANK[required];
}
