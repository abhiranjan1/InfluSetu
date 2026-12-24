import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { assertAgencyScope } from "../common/tenant/tenant-scoped.helper";
import type { AuthenticatedUser } from "../common/types/authenticated-user";

interface AssignedCreator {
  status: string;
  agreedFee: number | null;
  creator: { handle: string; platform: string };
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * White-label campaign report — Agency Professional / Enterprise feature (gated by PlanGuard
   * in the controller). "White-label" here means it carries the agency's own name, never
   * InfluSetu's, so it's presentable to the agency's own client as the agency's own work.
   */
  async generateCampaignReportHtml(user: AuthenticatedUser, campaignId: string): Promise<string> {
    const campaign = await this.prisma.client.campaign.findUnique({
      where: { id: campaignId },
      include: {
        workspace: { include: { agency: true } },
        creators: { include: { creator: true } },
      },
    });
    if (!campaign) throw new NotFoundException("Campaign not found.");
    assertAgencyScope(user, campaign.workspace.agencyId);

    const agencyName = escapeHtml(campaign.workspace.agency.name);
    const workspaceName = escapeHtml(campaign.workspace.name);
    const campaignName = escapeHtml(campaign.name);
    const generatedAt = new Date().toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" });

    const creatorRows = campaign.creators
      .map(
        (cc: AssignedCreator) => `
        <tr>
          <td>@${escapeHtml(cc.creator.handle)}</td>
          <td>${escapeHtml(cc.creator.platform)}</td>
          <td>${escapeHtml(cc.status.replaceAll("_", " ").toLowerCase())}</td>
          <td>${cc.agreedFee != null ? `₹${cc.agreedFee.toLocaleString("en-IN")}` : "—"}</td>
        </tr>`,
      )
      .join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${campaignName} — Campaign Report</title>
<style>
  body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; color: #1a1a1a; max-width: 800px; margin: 40px auto; padding: 0 20px; }
  header { border-bottom: 3px solid #111; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .meta { color: #666; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e5e5; font-size: 14px; }
  th { background: #f7f7f7; }
  .stat-grid { display: flex; gap: 16px; margin: 20px 0; }
  .stat { flex: 1; border: 1px solid #e5e5e5; border-radius: 8px; padding: 12px 16px; }
  .stat .label { font-size: 11px; color: #888; text-transform: uppercase; }
  .stat .value { font-size: 20px; font-weight: 600; margin-top: 4px; }
  footer { margin-top: 40px; font-size: 11px; color: #999; }
</style>
</head>
<body>
  <header>
    <h1>${agencyName}</h1>
    <div class="meta">Campaign report for ${workspaceName} · Generated ${generatedAt}</div>
  </header>

  <h2>${campaignName}</h2>
  <div class="stat-grid">
    <div class="stat"><div class="label">Status</div><div class="value">${escapeHtml(campaign.status.replaceAll("_", " ").toLowerCase())}</div></div>
    <div class="stat"><div class="label">Budget</div><div class="value">${campaign.budget != null ? `₹${campaign.budget.toLocaleString("en-IN")}` : "—"}</div></div>
    <div class="stat"><div class="label">Creators assigned</div><div class="value">${campaign.creators.length}</div></div>
  </div>

  ${campaign.goal ? `<p><strong>Goal:</strong> ${escapeHtml(campaign.goal)}</p>` : ""}

  <h3>Assigned creators</h3>
  <table>
    <thead><tr><th>Handle</th><th>Platform</th><th>Status</th><th>Agreed fee</th></tr></thead>
    <tbody>${creatorRows || `<tr><td colspan="4">No creators assigned yet.</td></tr>`}</tbody>
  </table>

  <footer>Prepared by ${agencyName}.</footer>
</body>
</html>`;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
