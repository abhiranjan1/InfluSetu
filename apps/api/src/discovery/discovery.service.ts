import { Injectable } from "@nestjs/common";
import { getCreatorDataProvider, type CreatorSearchFilters } from "@influsetu/creator-data";

@Injectable()
export class DiscoveryService {
  async search(filters: CreatorSearchFilters) {
    const provider = getCreatorDataProvider(filters.platform ?? "INSTAGRAM");
    const results = await provider.searchCreators(filters);
    return { provider: provider.name, count: results.length, results };
  }
}
