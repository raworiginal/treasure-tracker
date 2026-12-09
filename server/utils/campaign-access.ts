import { db } from "@nuxthub/db";
import { and, eq } from "drizzle-orm";
import type { H3Event } from "h3";
import { campaignIdSchema } from "~~/shared/campaigns/schemas/campaign";
import type { CampaignRole } from "~~/shared/campaigns/types";
import { campaignMemberships } from "../db/schema/campaigns";

type CampaignTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function requireCampaignMembership(
  event: H3Event,
  transaction?: CampaignTransaction,
) {
  const { user } = await requireUserSession(event);
  const campaignId = campaignIdSchema.safeParse(getRouterParam(event, "id"));
  if (!campaignId.success) {
    throw createError({
      statusCode: 404,
      statusMessage: "Campaign not found.",
    });
  }

  const query = (transaction ?? db)
    .select()
    .from(campaignMemberships)
    .where(
      and(
        eq(campaignMemberships.campaignId, campaignId.data),
        eq(campaignMemberships.userId, user.id),
      ),
    );
  // A role mutation locks the acting membership until its transaction commits.
  const [membership] = await (transaction ? query.for("update") : query);
  if (!membership) {
    throw createError({
      statusCode: 404,
      statusMessage: "Campaign not found.",
    });
  }

  return membership;
}

export async function requireCampaignRole(
  event: H3Event,
  roles: readonly CampaignRole[],
  transaction?: CampaignTransaction,
) {
  const membership = await requireCampaignMembership(event, transaction);
  if (!roles.includes(membership.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Campaign role required.",
    });
  }

  return membership;
}
