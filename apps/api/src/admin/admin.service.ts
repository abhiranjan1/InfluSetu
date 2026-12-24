import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /** Platform-wide aggregate stats — real counts from the live tables, not mock numbers. */
  async getOverview() {
    const [
      agencyCount,
      usersByRole,
      campaignsByStatus,
      subscriptionsByPlan,
      marketplaceListingCount,
      openMarketplaceListingCount,
      competitorHandleCount,
      creatorCount,
      totalCreditsIssued,
    ] = await Promise.all([
      this.prisma.client.agency.count(),
      this.prisma.client.user.groupBy({ by: ["role"], _count: { _all: true } }),
      this.prisma.client.campaign.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.client.subscription.groupBy({ by: ["plan"], _count: { _all: true } }),
      this.prisma.client.marketplaceListing.count(),
      this.prisma.client.marketplaceListing.count({ where: { status: "OPEN" } }),
      this.prisma.client.competitorHandle.count(),
      this.prisma.client.creator.count(),
      this.prisma.client.subscription.aggregate({ _sum: { credits: true } }),
    ]);

    return {
      agencyCount,
      creatorCount,
      usersByRole: usersByRole.map((r: { role: string; _count: { _all: number } }) => ({ role: r.role, count: r._count._all })),
      campaignsByStatus: campaignsByStatus.map((c: { status: string; _count: { _all: number } }) => ({
        status: c.status,
        count: c._count._all,
      })),
      subscriptionsByPlan: subscriptionsByPlan.map((s: { plan: string; _count: { _all: number } }) => ({
        plan: s.plan,
        count: s._count._all,
      })),
      marketplace: { totalListings: marketplaceListingCount, openListings: openMarketplaceListingCount },
      competitorHandlesTracked: competitorHandleCount,
      totalCreditsOutstanding: totalCreditsIssued._sum.credits ?? 0,
    };
  }

  /** Recent agency signups, newest first — enough for a support/sales view without exposing passwords etc. */
  async listRecentAgencies(limit = 20) {
    return this.prisma.client.agency.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        subscription: { select: { plan: true, credits: true } },
        users: { select: { id: true, email: true, role: true } },
        _count: { select: { workspaces: true } },
      },
    });
  }
}
