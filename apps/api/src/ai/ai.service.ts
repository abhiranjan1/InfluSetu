import { BadRequestException, Injectable } from "@nestjs/common";
import { getAIProvider } from "./ai-provider";
import { BillingService } from "../billing/billing.service";
import type { AuthenticatedUser } from "../common/types/authenticated-user";

const RUN_COST = Number(process.env.AI_AGENT_RUN_CREDIT_COST ?? 5);

@Injectable()
export class AiService {
  constructor(private readonly billingService: BillingService) {}

  async suggestShortlist(user: AuthenticatedUser, brief: string) {
    if (!user.agencyId) throw new BadRequestException("AI agent runs require an agency account.");

    // Debit credits BEFORE the (potentially paid, external) call, so a crash mid-call never
    // gives a free run — if the call then fails, this is refunded below.
    await this.billingService.spendCredits(user.agencyId, RUN_COST, "AI_AGENT_RUN", { brief: brief.slice(0, 200) });

    const provider = getAIProvider();
    try {
      const suggestion = await provider.suggestShortlist(brief);
      return { provider: provider.name, creditsSpent: RUN_COST, ...suggestion };
    } catch (err) {
      // Refund on failure so a vendor-side error doesn't silently cost the agency credits.
      await this.billingService.spendCredits(user.agencyId, -RUN_COST, "MANUAL_ADJUSTMENT", {
        reason: "ai_agent_run_failed_refund",
      });
      throw err;
    }
  }
}
