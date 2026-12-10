import { db } from "@nuxthub/db";
import { desc, eq } from "drizzle-orm";
import type { LedgerEntry } from "~~/shared/campaigns/ledger";
import { campaignLedger } from "../../../db/schema/campaign-ledger";
import { requireCampaignMembership } from "../../../utils/campaign-access";

export default defineEventHandler(async (event): Promise<LedgerEntry[]> => {
  const { campaignId } = await requireCampaignMembership(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  const entries = await db
    .select({
      id: campaignLedger.id,
      from: campaignLedger.from,
      to: campaignLedger.to,
      movement: campaignLedger.movement,
      reason: campaignLedger.reason,
      completedAt: campaignLedger.completedAt,
    })
    .from(campaignLedger)
    .where(eq(campaignLedger.campaignId, campaignId))
    .orderBy(desc(campaignLedger.completedAt), desc(campaignLedger.id));
  return entries.map((entry) => ({
    ...entry,
    completedAt: entry.completedAt.toISOString(),
  }));
});
