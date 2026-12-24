import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { Type } from "class-transformer";

export class SearchCreatorsDto {
  @IsOptional()
  @IsIn(["INSTAGRAM", "YOUTUBE", "TIKTOK"])
  platform?: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minFollowers?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxFollowers?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  minEngagementRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
