import { IsIn, IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";

export class CreateListingDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(10)
  description!: string;

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsIn(["INSTAGRAM", "YOUTUBE", "TIKTOK"])
  platform?: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  budgetMax?: number;
}
