import { Type } from "class-transformer";
import { IsNumber, Min } from "class-validator";

export class EngagementRateDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  followers!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgLikes!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgComments!: number;
}
