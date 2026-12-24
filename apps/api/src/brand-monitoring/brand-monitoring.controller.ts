import { Body, Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { BrandMonitoringService } from "./brand-monitoring.service";
import { AddCompetitorHandleDto } from "./dto/add-competitor-handle.dto";

@Controller("brand-monitoring")
@UseGuards(JwtAuthGuard)
export class BrandMonitoringController {
  constructor(private readonly brandMonitoringService: BrandMonitoringService) {}

  @Post("handles")
  addHandle(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddCompetitorHandleDto) {
    return this.brandMonitoringService.addHandle(user, dto);
  }

  @Get("handles")
  listHandles(@CurrentUser() user: AuthenticatedUser) {
    return this.brandMonitoringService.listHandles(user);
  }

  @Delete("handles/:id")
  removeHandle(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.brandMonitoringService.removeHandle(user, id);
  }

  @Get("comparison")
  getComparison(@CurrentUser() user: AuthenticatedUser) {
    return this.brandMonitoringService.getComparison(user);
  }
}
