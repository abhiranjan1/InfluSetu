import { IsDateString, IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateCampaignDto {
  @IsString()
  workspaceId!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  goal?: string;

  @IsOptional()
  @IsDateString()
  deadline?: string;
}
