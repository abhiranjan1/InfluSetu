import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { assertAgencyScope, agencyScopeWhere } from "../common/tenant/tenant-scoped.helper";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { getCreatorDataProvider, type Platform } from "@influsetu/creator-data";
import type { AddCompetitorHandleDto } from "./dto/add-competitor-handle.dto";

interface TrackedHandle {
  id: string;
  label: string;
  handle: string;
  platform: string;
}

@Injectable()
export class BrandMonitoringService {
  constructor(private readonly prisma: PrismaService) {}

  async addHandle(user: AuthenticatedUser, dto: AddCompetitorHandleDto) {
    if (!user.agencyId) throw new BadRequestException("Only agency accounts can track competitor handles.");
    return this.prisma.client.competitorHandle.create({
      data: { agencyId: user.agencyId, label: dto.label, handle: dto.handle, platform: dto.platform },
    });
  }

  async listHandles(user: AuthenticatedUser) {
    return this.prisma.client.competitorHandle.findMany({
      where: agencyScopeWhere(user),
      orderBy: { createdAt: "desc" },
    });
  }

  async removeHandle(user: AuthenticatedUser, id: string) {
    const handle = await this.prisma.client.competitorHandle.findUnique({ where: { id } });
    if (!handle) throw new NotFoundException("Tracked handle not found.");
    assertAgencyScope(user, handle.agencyId);
    await this.prisma.client.competitorHandle.delete({ where: { id } });
    return { deleted: true };
  }

  /**
   * Live comparison across every tracked handle — pulls through the same CreatorDataProvider
   * used by Discovery, so Brand Monitoring never has its own separate (and possibly
   * inconsistent) data-fetching path.
   */
  async getComparison(user: AuthenticatedUser) {
    const handles = await this.listHandles(user);

    const rows = await Promise.all(
      handles.map(async (h: TrackedHandle) => {
        try {
          const provider = getCreatorDataProvider(h.platform as Platform);
          const profile = await provider.getCreatorProfile(h.handle, h.platform as Platform);
          // CreatorDataProvider returns followers/engagementRate as LabelledValue<number> objects
          // ({value, label}), not bare numbers — flatten to the number the web UI actually
          // renders with .toLocaleString(), since a labelled object there just prints "[object
          // Object]" instead of the figure.
          return {
            id: h.id,
            label: h.label,
            handle: h.handle,
            platform: h.platform,
            followers: profile?.followers.value ?? null,
            engagementRate: profile?.engagementRate.value ?? null,
            error: profile ? null : "No profile found for this handle.",
          };
        } catch (err) {
          return {
            id: h.id,
            label: h.label,
            handle: h.handle,
            platform: h.platform,
            followers: null,
            engagementRate: null,
            error: err instanceof Error ? err.message : "Lookup failed.",
          };
        }
      }),
    );

    return { count: rows.length, rows };
  }
}
