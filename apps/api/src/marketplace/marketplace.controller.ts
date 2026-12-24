import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { MarketplaceService } from "./marketplace.service";
import { CreateListingDto } from "./dto/create-listing.dto";
import { ApplyToListingDto } from "./dto/apply-to-listing.dto";
import { UpdateApplicationStatusDto } from "./dto/update-application-status.dto";
import { UpdateListingStatusDto } from "./dto/update-listing-status.dto";

@Controller("marketplace")
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  // --- Public (no login) — this is the two-sided part: any creator can browse and apply. ---

  @Get("listings")
  browse(@Query("niche") niche?: string, @Query("platform") platform?: string) {
    return this.marketplaceService.browseOpenListings(niche, platform);
  }

  @Get("listings/:id")
  findOnePublic(@Param("id") id: string) {
    return this.marketplaceService.findOnePublic(id);
  }

  @Post("listings/:id/apply")
  apply(@Param("id") id: string, @Body() dto: ApplyToListingDto) {
    return this.marketplaceService.apply(id, dto);
  }

  // --- Signed-in creator (JWT, any role) — same apply action, but tracked against their account. ---

  @Post("listings/:id/apply-as-user")
  @UseGuards(JwtAuthGuard)
  applyAsUser(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: ApplyToListingDto) {
    return this.marketplaceService.applyAsUser(user.id, id, dto);
  }

  @Get("my-applications")
  @UseGuards(JwtAuthGuard)
  myApplications(@CurrentUser() user: AuthenticatedUser) {
    return this.marketplaceService.myApplications(user.id);
  }

  // --- Agency-side (JWT) ---

  @Post("listings")
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateListingDto) {
    return this.marketplaceService.createListing(user, dto);
  }

  @Get("my-listings")
  @UseGuards(JwtAuthGuard)
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.marketplaceService.findMine(user);
  }

  @Patch("listings/:id/status")
  @UseGuards(JwtAuthGuard)
  updateStatus(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string, @Body() dto: UpdateListingStatusDto) {
    return this.marketplaceService.updateStatus(user, id, dto.status);
  }

  @Get("listings/:id/applications")
  @UseGuards(JwtAuthGuard)
  listApplications(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.marketplaceService.listApplications(user, id);
  }

  @Patch("listings/:id/applications/:applicationId/status")
  @UseGuards(JwtAuthGuard)
  updateApplicationStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Param("applicationId") applicationId: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.marketplaceService.updateApplicationStatus(user, id, applicationId, dto.status);
  }
}
