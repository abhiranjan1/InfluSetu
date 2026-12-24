import { BadRequestException } from "@nestjs/common";

// Mirrors the CampaignStatus / CampaignCreatorStatus enums in packages/db/prisma/schema.prisma.
// Defined as plain string-literal unions (rather than imported from @influsetu/db) so this
// workflow module — and its unit tests — don't depend on `prisma generate` having been run.
// The Prisma-generated enums are structurally identical strings, so they assign cleanly here.
export type CampaignStatus =
  | "DRAFT"
  | "INVITATION_SENT"
  | "NEGOTIATION"
  | "CONFIRMED"
  | "CONTENT_SUBMITTED"
  | "CONTENT_APPROVED"
  | "PUBLISHED"
  | "REPORTED"
  | "CANCELLED";

export type CampaignCreatorStatus =
  | "INVITED"
  | "NEGOTIATING"
  | "CONFIRMED"
  | "DECLINED"
  | "CONTENT_SUBMITTED"
  | "CONTENT_APPROVED"
  | "PUBLISHED";

/**
 * Campaign status workflow — PRD Module: Campaign Management.
 * draft -> invitation sent -> negotiation -> confirmed -> content submitted ->
 * content approved -> published -> reported. CANCELLED is reachable from any
 * non-terminal state (a campaign can be called off at any point before it's reported).
 */
export const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: ["INVITATION_SENT", "CANCELLED"],
  INVITATION_SENT: ["NEGOTIATION", "CANCELLED"],
  NEGOTIATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CONTENT_SUBMITTED", "CANCELLED"],
  CONTENT_SUBMITTED: ["CONTENT_APPROVED", "CANCELLED"],
  CONTENT_APPROVED: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["REPORTED"],
  REPORTED: [],
  CANCELLED: [],
};

export const CAMPAIGN_CREATOR_TRANSITIONS: Record<CampaignCreatorStatus, CampaignCreatorStatus[]> = {
  INVITED: ["NEGOTIATING", "DECLINED"],
  NEGOTIATING: ["CONFIRMED", "DECLINED"],
  CONFIRMED: ["CONTENT_SUBMITTED", "DECLINED"],
  CONTENT_SUBMITTED: ["CONTENT_APPROVED"],
  CONTENT_APPROVED: ["PUBLISHED"],
  PUBLISHED: [],
  DECLINED: [],
};

export function assertValidTransition<T extends string>(
  table: Record<T, T[]>,
  from: T,
  to: T,
): void {
  if (from === to) return; // idempotent no-op update (e.g. re-saving the same status) is allowed
  const allowed = table[from] ?? [];
  if (!allowed.includes(to)) {
    throw new BadRequestException(
      `Cannot move from "${from}" to "${to}". Valid next states: ${allowed.length ? allowed.join(", ") : "(none — terminal state)"}.`,
    );
  }
}
