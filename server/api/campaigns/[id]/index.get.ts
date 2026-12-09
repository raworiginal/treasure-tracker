import { user } from "#auth/schema";
import { db } from "@nuxthub/db";
import { eq } from "drizzle-orm";
import type { CampaignDetail } from "~~/shared/campaigns/types";
import { campaignMemberships, campaigns } from "../../../db/schema/campaigns";
import { requireCampaignMembership } from "../../../utils/campaign-access";

export default defineEventHandler(async (event): Promise<CampaignDetail> => {
  const membership = await requireCampaignMembership(event);
  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, membership.campaignId));
  if (!campaign) {
    throw createError({
      statusCode: 404,
      statusMessage: "Campaign not found.",
    });
  }

  const members = await db
    .select({
      userId: campaignMemberships.userId,
      name: user.name,
      role: campaignMemberships.role,
    })
    .from(campaignMemberships)
    .innerJoin(user, eq(user.id, campaignMemberships.userId))
    .where(eq(campaignMemberships.campaignId, campaign.id))
    .orderBy(campaignMemberships.role, user.name, user.id);

  return {
    id: campaign.id,
    name: campaign.name,
    role: membership.role,
    members,
    invitePath:
      membership.role === "dm"
        ? `/app/campaigns/join/${campaign.inviteToken}`
        : null,
  };
});
