import { Body, Controller, Post } from "@nestjs/common";
import { CalculatorsService } from "./calculators.service";
import { EngagementRateDto } from "./dto/engagement-rate.dto";
import { FakeFollowerCheckDto } from "./dto/fake-follower-check.dto";
import { PaidVsOrganicDto } from "./dto/paid-vs-organic.dto";

// Deliberately NOT behind JwtAuthGuard: these are the public, no-login lead-gen tools
// described in the PRD's "Free public calculators" module.
@Controller("calculators")
export class CalculatorsController {
  constructor(private readonly calculatorsService: CalculatorsService) {}

  @Post("engagement-rate")
  engagementRate(@Body() dto: EngagementRateDto) {
    return this.calculatorsService.engagementRate(dto);
  }

  @Post("fake-follower-check")
  fakeFollowerCheck(@Body() dto: FakeFollowerCheckDto) {
    return this.calculatorsService.fakeFollowerCheck(dto);
  }

  @Post("paid-vs-organic")
  paidVsOrganic(@Body() dto: PaidVsOrganicDto) {
    return this.calculatorsService.paidVsOrganic(dto);
  }
}
