import { BadRequestException, Controller, Get, Param, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CreatorsService } from "./creators.service";
import type { Platform } from "@influsetu/creator-data";

const VALID_PLATFORMS = ["INSTAGRAM", "YOUTUBE", "TIKTOK"];

@Controller("creators")
@UseGuards(JwtAuthGuard)
export class CreatorsController {
  constructor(private readonly creatorsService: CreatorsService) {}

  @Get(":platform/:handle")
  getProfile(@Param("platform") platform: string, @Param("handle") handle: string) {
    const normalized = platform.toUpperCase();
    if (!VALID_PLATFORMS.includes(normalized)) {
      throw new BadRequestException(`Unsupported platform "${platform}". Use one of: ${VALID_PLATFORMS.join(", ")}.`);
    }
    return this.creatorsService.getProfile(normalized as Platform, handle);
  }
}
