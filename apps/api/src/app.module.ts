import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthModule } from "./health/health.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { WorkspacesModule } from "./workspaces/workspaces.module";
import { DiscoveryModule } from "./discovery/discovery.module";
import { CreatorsModule } from "./creators/creators.module";
import { CalculatorsModule } from "./calculators/calculators.module";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { BillingModule } from "./billing/billing.module";
import { AiModule } from "./ai/ai.module";
import { MarketplaceModule } from "./marketplace/marketplace.module";
import { BrandMonitoringModule } from "./brand-monitoring/brand-monitoring.module";
import { SentimentModule } from "./sentiment/sentiment.module";
import { ReportsModule } from "./reports/reports.module";
import { AdminModule } from "./admin/admin.module";

@Module({
  imports: [
    // Global default: 60 requests/minute per IP. Auth's sensitive endpoints (register, login,
    // forgot/reset-password) set a stricter per-route limit with @Throttle() since those are
    // exactly the ones worth protecting against brute-force/enumeration — see auth.controller.ts.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    WorkspacesModule,
    DiscoveryModule,
    CreatorsModule,
    CalculatorsModule,
    CampaignsModule,
    BillingModule,
    AiModule,
    MarketplaceModule,
    BrandMonitoringModule,
    SentimentModule,
    ReportsModule,
    AdminModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
