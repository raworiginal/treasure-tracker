import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { eq } from "drizzle-orm";
import { joinCampaignSchema } from "~~/shared/campaigns/schemas/campaign";
import { campaignMemberships, campaigns } from "../../db/schema/campaigns";

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event);
  assertSameOriginJsonRequest(event);
  const input = joinCampaignSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid invitation.",
    });
  }

  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(eq(campaigns.inviteToken, input.data.token));
  if (!campaign) {
    throw createError({
      statusCode: 404,
      statusMessage: "Invitation not found.",
    });
  }

  await db
    .insert(campaignMemberships)
    .values({ campaignId: campaign.id, userId: user.id, role: "player" })
    .onConflictDoNothing({
      target: [campaignMemberships.campaignId, campaignMemberships.userId],
    });

  return campaign;
});
