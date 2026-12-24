import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { analyzeBatch } from "./sentiment-analyzer";
import { AnalyzeSentimentDto } from "./dto/analyze-sentiment.dto";

@Controller("sentiment")
@UseGuards(JwtAuthGuard)
export class SentimentController {
  @Post("analyze")
  analyze(@Body() dto: AnalyzeSentimentDto) {
    return analyzeBatch(dto.texts);
  }
}
