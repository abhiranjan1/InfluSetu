import { IsIn, IsString, MinLength } from "class-validator";

export class AddCompetitorHandleDto {
  @IsString()
  @MinLength(1)
  label!: string;

  @IsString()
  handle!: string;

  @IsIn(["INSTAGRAM", "YOUTUBE", "TIKTOK"])
  platform!: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";
}
