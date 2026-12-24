import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class ApplyToListingDto {
  @IsString()
  handle!: string;

  @IsIn(["INSTAGRAM", "YOUTUBE", "TIKTOK"])
  platform!: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}
