# Third-Party API Integrations

Tracks every external integration: what it's for, access status, and where its adapter lives.

| Integration | Purpose | Access status | Adapter location |
| --- | --- | --- | --- |
| Meta Graph API (Instagram `business_discovery`) | Public creator profile/metrics lookup without the creator connecting their account | Not yet applied for Advanced Access | `packages/creator-data/src/providers/instagram.ts` (code written, needs `META_ACCESS_TOKEN` + `META_IG_BUSINESS_ID`) |
| YouTube Data API | Channel/video statistics for discovery and analytics | Not yet provisioned | `packages/creator-data/src/providers/youtube.ts` (code written, needs `YOUTUBE_API_KEY`) |
| TikTok Display API (Login Kit) | Self-connect profile lookup for a creator who links their own account | Not yet provisioned, and **structurally limited even once it is**: TikTok has no `business_discovery`-equivalent endpoint, so arbitrary-handle discovery is not possible on TikTok at all (its Research API, which comes closer, is restricted to approved academic/safety researchers, not commercial products) | `packages/creator-data/src/providers/tiktok.ts` (code written, needs `TIKTOK_CLIENT_KEY` + `TIKTOK_CLIENT_SECRET` for Login Kit, plus each creator's own OAuth token per lookup) |
| Creator-data aggregator (vendor TBD) | Fallback/launch-speed path if direct API review is too slow | Needs vendor quotes (open question from the Research & Strategy doc) | `getCreatorDataProvider()` in `packages/creator-data/src/index.ts` has the `"aggregator"` mode reserved but not implemented |
| Razorpay | Subscription billing + usage-credit top-ups | Not yet provisioned | `apps/api/src/billing` — order creation + webhook signature verification code written and unit-tested; needs `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` to actually process payments |
| Claude (Anthropic) | AI agent reasoning (shortlist suggestions), premium tier | API key not yet provisioned; spend cap required before use | `apps/api/src/ai/ai-provider.ts` (`AnthropicAIProvider`) |
| OpenAI | AI agent reasoning, cheaper fallback tier | API key not yet provisioned | `apps/api/src/ai/ai-provider.ts` (`OpenAIAIProvider`) |
| Google OAuth | Social login | Client ID/secret not yet provisioned | `apps/api/src/auth/strategies/google.strategy.ts` |

**Rule:** every integration goes behind an internal interface (`CreatorDataProvider`, `AIProvider`) per the PRD's
API architecture section — product code never calls a vendor SDK directly. Both interfaces default to a
deterministic mock implementation (`CREATOR_DATA_PROVIDER_MODE=mock`, `AI_PROVIDER_MODE=mock`) so the whole
product runs and is demoable with zero external accounts; switching to real data/AI is a one-line env change
once credentials are provisioned.

## Endpoints added in this pass

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /discovery/search` | JWT | Search creators via the active `CreatorDataProvider` |
| `GET /creators/:platform/:handle` | JWT | Creator profile + derived authenticity score |
| `POST /calculators/engagement-rate` | None (public) | Free engagement-rate calculator |
| `POST /calculators/fake-follower-check` | None (public) | Free authenticity/fake-follower risk checker |
| `POST /campaigns` | JWT | Create a campaign under a workspace |
| `GET /campaigns` | JWT | List campaigns (tenant-scoped) |
| `GET /campaigns/:id` | JWT | Campaign detail |
| `PATCH /campaigns/:id/status` | JWT | Move a campaign through its status workflow |
| `POST /campaigns/:id/creators` | JWT | Assign (or update) a creator on a campaign |
| `PATCH /campaigns/:id/creators/:campaignCreatorId/status` | JWT | Move a campaign-creator assignment through its sub-workflow |
| `POST /billing/topup` | JWT | Create a Razorpay order for a credit top-up |
| `GET /billing/usage` | JWT | Current plan, credit balance, recent ledger entries |
| `POST /billing/webhooks/razorpay` | Razorpay signature (no JWT) | Payment-captured webhook; verifies HMAC before crediting anything |
| `POST /ai/shortlist-suggestion` | JWT | Brief → niche/platform/follower-range suggestion; spends credits, refunds on provider failure |
| `POST /workspaces` | JWT | Create a client workspace under the caller's agency |
| `GET /workspaces` | JWT | List the caller's client workspaces |
| `GET /marketplace/listings` | None (public) | Browse OPEN marketplace listings, filterable by niche/platform |
| `GET /marketplace/listings/:id` | None (public) | Listing detail |
| `POST /marketplace/listings/:id/apply` | None (public) | Apply to a listing anonymously (handle + platform, no account needed) |
| `POST /marketplace/listings/:id/apply-as-user` | JWT | Same, but tagged to the signed-in creator's own application history |
| `GET /marketplace/my-applications` | JWT | A signed-in creator's own application history |
| `POST /marketplace/listings` | JWT | Agency posts a new listing |
| `GET /marketplace/my-listings` | JWT | Agency's own listings + applications (tenant-scoped) |
| `PATCH /marketplace/listings/:id/status` | JWT | Open/close a listing |
| `GET /marketplace/listings/:id/applications` | JWT | Applications on one of the agency's own listings |
| `PATCH /marketplace/listings/:id/applications/:applicationId/status` | JWT | Accept/reject an application |
| `POST /brand-monitoring/handles` | JWT | Track a competitor/own-brand handle |
| `GET /brand-monitoring/handles` | JWT | List tracked handles (tenant-scoped) |
| `DELETE /brand-monitoring/handles/:id` | JWT | Stop tracking a handle |
| `GET /brand-monitoring/comparison` | JWT | Live side-by-side comparison via the active `CreatorDataProvider` |
| `POST /sentiment/analyze` | JWT | Batch sentiment scoring (lexicon-based, English + Hinglish) |
| `POST /calculators/paid-vs-organic` | None (public) | Paid vs. organic reach/engagement comparison |
| `GET /reports/campaigns/:id/white-label` | JWT + `AGENCY_PROFESSIONAL`+ plan | Server-rendered HTML report branded with the agency's own name |
| `GET /admin/overview` | JWT + `SUPER_ADMIN` role | Platform-wide aggregate stats |
| `GET /admin/agencies` | JWT + `SUPER_ADMIN` role | Recent agency/tenant signups |
| `POST /auth/bootstrap-super-admin` | Shared secret (`ADMIN_BOOTSTRAP_SECRET`), one-time | Provisions the first Super Admin account |

## Web UI pages added in this pass

All of the following are real pages wired to the endpoints above — not mockups:

| Page | Needs login? | Notes |
| --- | --- | --- |
| `/login`, `/register` | No | Stores the JWT in `localStorage`; registering creates a new Agency tenant |
| `/discovery` | Yes | Search form → `GET /discovery/search` |
| `/creators/[platform]/[handle]` | Yes | Profile + authenticity breakdown |
| `/campaigns`, `/campaigns/[id]` | Yes | Create workspace/campaign, move status, assign creators |
| `/billing` | Yes | Plan, credit balance, ledger; top-up button exercises the real Razorpay order-creation API (errors without real keys, by design) |
| `/ai-agent` | Yes | Brief → shortlist suggestion, using the mock reasoning engine by default |
| `/calculators` | No | Now three tools: engagement rate, fake-follower check, paid-vs-organic |
| `/marketplace` | No | Public browse + apply; applies as the signed-in user automatically if logged in as Influencer |
| `/marketplace/manage` | Yes | Agency: post listings, review/accept/reject applications |
| `/brand-monitoring` | Yes | Track competitor handles, run live comparison |
| `/sentiment` | Yes | Paste comments, get a per-comment + overall sentiment breakdown |
| `/admin` | Yes (Super Admin) | Live platform-wide stats + recent tenants |
| `/brand` | Yes | Own campaigns (active/completed) + plan/credit summary |
| `/influencer` | Yes | Own Marketplace application history |

Every page above also has a working language switcher (English/Hindi today — see `apps/web/src/lib/i18n`).
