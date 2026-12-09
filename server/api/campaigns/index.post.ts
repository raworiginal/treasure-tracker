import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { createCampaignSchema } from "~~/shared/campaigns/schemas/campaign";
import { campaignMemberships, campaigns } from "../../db/schema/campaigns";

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event);
  assertSameOriginJsonRequest(event);
  const input = createCampaignSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid campaign name.",
    });
  }

  return db.transaction(async (transaction) => {
    const [campaign] = await transaction
      .insert(campaigns)
      .values(input.data)
      .returning({ id: campaigns.id });
    if (!campaign) {
      throw createError({
        statusCode: 500,
        statusMessage: "Campaign was not created.",
      });
    }

    await transaction.insert(campaignMemberships).values({
      campaignId: campaign.id,
      userId: user.id,
      role: "dm",
    });

    return campaign;
  });
});
