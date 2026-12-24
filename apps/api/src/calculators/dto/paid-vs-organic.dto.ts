import { Type } from "class-transformer";
import { IsNumber, Min } from "class-validator";

export class PaidVsOrganicDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  organicReach!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  organicEngagements!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  paidReach!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  paidEngagements!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  paidSpend!: number;
}
