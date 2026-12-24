import { IsIn } from "class-validator";

const STATUSES = [
  "DRAFT",
  "INVITATION_SENT",
  "NEGOTIATION",
  "CONFIRMED",
  "CONTENT_SUBMITTED",
  "CONTENT_APPROVED",
  "PUBLISHED",
  "REPORTED",
  "CANCELLED",
] as const;

export class UpdateCampaignStatusDto {
  @IsIn(STATUSES)
  status!: (typeof STATUSES)[number];
}
