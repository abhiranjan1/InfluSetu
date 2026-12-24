import { IsIn } from "class-validator";

const STATUSES = ["INVITED", "NEGOTIATING", "CONFIRMED", "DECLINED", "CONTENT_SUBMITTED", "CONTENT_APPROVED", "PUBLISHED"] as const;

export class UpdateCampaignCreatorStatusDto {
  @IsIn(STATUSES)
  status!: (typeof STATUSES)[number];
}
