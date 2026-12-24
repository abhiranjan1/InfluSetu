import { Type } from "class-transformer";
import { IsNumber, IsOptional, Max, Min } from "class-validator";

export class FakeFollowerCheckDto {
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

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1)
  genericCommentShare?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  weeklyGrowthRate?: number;
}
