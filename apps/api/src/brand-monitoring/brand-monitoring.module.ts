import { Module } from "@nestjs/common";
import { BrandMonitoringController } from "./brand-monitoring.controller";
import { BrandMonitoringService } from "./brand-monitoring.service";

@Module({
  controllers: [BrandMonitoringController],
  providers: [BrandMonitoringService],
})
export class BrandMonitoringModule {}
