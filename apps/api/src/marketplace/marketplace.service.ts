import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { assertAgencyScope, agencyScopeWhere } from "../common/tenant/tenant-scoped.helper";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import type { CreateListingDto } from "./dto/create-listing.dto";
import type { ApplyToListingDto } from "./dto/apply-to-listing.dto";

@Injectable()
export class MarketplaceService {
  constructor(private readonly prisma: PrismaService) {}

  async createListing(user: AuthenticatedUser, dto: CreateListingDto) {
    if (!user.agencyId) throw new BadRequestException("Only agency accounts can post marketplace listings.");
    return this.prisma.client.marketplaceListing.create({
      data: {
        agencyId: user.agencyId,
        title: dto.title,
        description: dto.description,
        niche: dto.niche,
        platform: dto.platform,
        budgetMin: dto.budgetMin,
        budgetMax: dto.budgetMax,
      },
    });
  }

  /** Public browse — no auth. Only OPEN listings are visible; anyone can see what's available to apply to. */
  async browseOpenListings(niche?: string, platform?: string) {
    return this.prisma.client.marketplaceListing.findMany({
      where: {
        status: "OPEN",
        niche: niche ?? undefined,
        platform: (platform as any) ?? undefined,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /** Agency's own listings (any status), tenant-scoped. */
  async findMine(user: AuthenticatedUser) {
    return this.prisma.client.marketplaceListing.findMany({
      where: agencyScopeWhere(user),
      include: { applications: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async findOnePublic(id: string) {
    const listing = await this.prisma.client.marketplaceListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("Listing not found.");
    return listing;
  }

  async updateStatus(user: AuthenticatedUser, id: string, status: "OPEN" | "CLOSED") {
    const listing = await this.findOwned(user, id);
    return this.prisma.client.marketplaceListing.update({ where: { id: listing.id }, data: { status } });
  }

  /** Public apply — no auth. A creator applying isn't necessarily an onboarded platform user. */
  async apply(listingId: string, dto: ApplyToListingDto) {
    const listing = await this.prisma.client.marketplaceListing.findUnique({ where: { id: listingId } });
    if (!listing) throw new NotFoundException("Listing not found.");
    if (listing.status !== "OPEN") throw new BadRequestException("This listing is no longer accepting applications.");

    return this.prisma.client.marketplaceApplication.create({
      data: { listingId, handle: dto.handle, platform: dto.platform, message: dto.message },
    });
  }

  /** Same as `apply`, but for a signed-in user — tags the application so it shows up in their history. */
  async applyAsUser(userId: string, listingId: string, dto: ApplyToListingDto) {
    const listing = await this.prisma.client.marketplaceListing.findUnique({ where: { id: listingId } });
    if (!listing) throw new NotFoundException("Listing not found.");
    if (listing.status !== "OPEN") throw new BadRequestException("This listing is no longer accepting applications.");

    return this.prisma.client.marketplaceApplication.create({
      data: { listingId, handle: dto.handle, platform: dto.platform, message: dto.message, appliedByUserId: userId },
    });
  }

  /** A signed-in creator's own application history, newest first, with enough listing context to be useful. */
  async myApplications(userId: string) {
    return this.prisma.client.marketplaceApplication.findMany({
      where: { appliedByUserId: userId },
      include: { listing: { select: { id: true, title: true, status: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async listApplications(user: AuthenticatedUser, listingId: string) {
    const listing = await this.findOwned(user, listingId);
    return this.prisma.client.marketplaceApplication.findMany({
      where: { listingId: listing.id },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateApplicationStatus(user: AuthenticatedUser, listingId: string, applicationId: string, status: "ACCEPTED" | "REJECTED") {
    await this.findOwned(user, listingId); // enforces tenant scope on the parent listing
    const application = await this.prisma.client.marketplaceApplication.findUnique({ where: { id: applicationId } });
    if (!application || application.listingId !== listingId) {
      throw new NotFoundException("Application not found on this listing.");
    }
    return this.prisma.client.marketplaceApplication.update({ where: { id: applicationId }, data: { status } });
  }

  private async findOwned(user: AuthenticatedUser, id: string) {
    const listing = await this.prisma.client.marketplaceListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("Listing not found.");
    assertAgencyScope(user, listing.agencyId);
    return listing;
  }
}
