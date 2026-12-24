import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { assertAgencyScope, agencyScopeWhere } from "../common/tenant/tenant-scoped.helper";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { assertValidTransition, CAMPAIGN_TRANSITIONS, CAMPAIGN_CREATOR_TRANSITIONS } from "./campaign-workflow";
import type { CreateCampaignDto } from "./dto/create-campaign.dto";
import type { AssignCreatorDto } from "./dto/assign-creator.dto";

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthenticatedUser, dto: CreateCampaignDto) {
    const workspace = await this.prisma.client.clientWorkspace.findUnique({ where: { id: dto.workspaceId } });
    if (!workspace) throw new NotFoundException("Workspace not found.");
    assertAgencyScope(user, workspace.agencyId);

    return this.prisma.client.campaign.create({
      data: {
        workspaceId: dto.workspaceId,
        name: dto.name,
        budget: dto.budget,
        goal: dto.goal,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      },
    });
  }

  async findAll(user: AuthenticatedUser, workspaceId?: string) {
    return this.prisma.client.campaign.findMany({
      where: {
        workspaceId,
        workspace: { is: agencyScopeWhere(user) },
      },
      include: { creators: { include: { creator: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(user: AuthenticatedUser, id: string) {
    const campaign = await this.prisma.client.campaign.findUnique({
      where: { id },
      include: { workspace: true, creators: { include: { creator: true } } },
    });
    if (!campaign) throw new NotFoundException("Campaign not found.");
    assertAgencyScope(user, campaign.workspace.agencyId);
    return campaign;
  }

  async updateStatus(user: AuthenticatedUser, id: string, status: string) {
    const campaign = await this.findOne(user, id);
    assertValidTransition(CAMPAIGN_TRANSITIONS, campaign.status as any, status as any);
    return this.prisma.client.campaign.update({ where: { id }, data: { status: status as any } });
  }

  async assignCreator(user: AuthenticatedUser, campaignId: string, dto: AssignCreatorDto) {
    await this.findOne(user, campaignId); // throws if out of scope / not found

    const creator = await this.prisma.client.creator.upsert({
      where: { handle_platform: { handle: dto.handle, platform: dto.platform } },
      create: { handle: dto.handle, platform: dto.platform },
      update: {},
    });

    return this.prisma.client.campaignCreator.upsert({
      where: { campaignId_creatorId: { campaignId, creatorId: creator.id } },
      create: { campaignId, creatorId: creator.id, agreedFee: dto.agreedFee },
      update: { agreedFee: dto.agreedFee },
      include: { creator: true },
    });
  }

  async updateCreatorStatus(user: AuthenticatedUser, campaignId: string, campaignCreatorId: string, status: string) {
    await this.findOne(user, campaignId); // enforces tenant scope on the parent campaign

    const campaignCreator = await this.prisma.client.campaignCreator.findUnique({ where: { id: campaignCreatorId } });
    if (!campaignCreator || campaignCreator.campaignId !== campaignId) {
      throw new NotFoundException("Creator assignment not found on this campaign.");
    }

    assertValidTransition(CAMPAIGN_CREATOR_TRANSITIONS, campaignCreator.status as any, status as any);
    return this.prisma.client.campaignCreator.update({ where: { id: campaignCreatorId }, data: { status: status as any } });
  }
}
