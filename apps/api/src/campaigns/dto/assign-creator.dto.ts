import { IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

export class AssignCreatorDto {
  @IsString()
  handle!: string;

  @IsIn(["INSTAGRAM", "YOUTUBE", "TIKTOK"])
  platform!: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";

  @IsOptional()
  @IsInt()
  @Min(0)
  agreedFee?: number;
}
