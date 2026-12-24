import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { AiService } from "./ai.service";
import { ShortlistSuggestionDto } from "./dto/shortlist-suggestion.dto";

@Controller("ai")
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("shortlist-suggestion")
  suggestShortlist(@CurrentUser() user: AuthenticatedUser, @Body() dto: ShortlistSuggestionDto) {
    return this.aiService.suggestShortlist(user, dto.brief);
  }
}
