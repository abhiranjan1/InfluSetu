import { Controller, Get, Header, Param, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PlanGuard } from "../common/guards/plan.guard";
import { RequirePlan } from "../common/decorators/require-plan.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { ReportsService } from "./reports.service";

@Controller("reports")
@UseGuards(JwtAuthGuard, PlanGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("campaigns/:id/white-label")
  @RequirePlan("AGENCY_PROFESSIONAL")
  @Header("Content-Type", "text/html")
  async getWhiteLabelReport(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.reportsService.generateCampaignReportHtml(user, id);
  }
}
