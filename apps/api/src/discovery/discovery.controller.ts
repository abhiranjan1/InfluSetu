import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { DiscoveryService } from "./discovery.service";
import { SearchCreatorsDto } from "./dto/search-creators.dto";

@Controller("discovery")
@UseGuards(JwtAuthGuard)
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get("search")
  search(@Query() query: SearchCreatorsDto) {
    return this.discoveryService.search(query);
  }
}
