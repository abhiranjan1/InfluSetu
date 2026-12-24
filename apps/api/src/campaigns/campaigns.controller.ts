import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { CampaignsService } from "./campaigns.service";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { UpdateCampaignStatusDto } from "./dto/update-campaign-status.dto";
import { AssignCreatorDto } from "./dto/assign-creator.dto";
import { UpdateCampaignCreatorStatusDto } from "./dto/update-campaign-creator-status.dto";

@Controller("campaigns")
@UseGuards(JwtAuthGuard)
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCampaignDto) {
    return this.campaignsService.create(user, dto);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser, @Query("workspaceId") workspaceId?: string) {
    return this.campaignsService.findAll(user, workspaceId);
  }

  @Get(":id")
  findOne(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.campaignsService.findOne(user, id);
  }

  @Patch(":id/status")
  updateStatus(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: UpdateCampaignStatusDto) {
    return this.campaignsService.updateStatus(user, id, dto.status);
  }

  @Post(":id/creators")
  assignCreator(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: AssignCreatorDto) {
    return this.campaignsService.assignCreator(user, id, dto);
  }

  @Patch(":id/creators/:campaignCreatorId/status")
  updateCreatorStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Param("campaignCreatorId") campaignCreatorId: string,
    @Body() dto: UpdateCampaignCreatorStatusDto,
  ) {
    return this.campaignsService.updateCreatorStatus(user, id, campaignCreatorId, dto.status);
  }
}
