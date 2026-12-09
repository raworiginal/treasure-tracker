import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { and, eq, inArray, ne } from "drizzle-orm";
import { assignTreasurerSchema } from "~~/shared/campaigns/schemas/campaign";
import { campaignMemberships } from "../../../db/schema/campaigns";
import { requireCampaignRole } from "../../../utils/campaign-access";

export default defineEventHandler(async (event) => {
  // Resolve the request's session before taking a transaction connection.
  await requireUserSession(event);
  assertSameOriginJsonRequest(event);
  const body: unknown = await readBody(event);

  await db.transaction(async (transaction) => {
    const { campaignId } = await requireCampaignRole(
      event,
      ["dm"],
      transaction,
    );
    const input = assignTreasurerSchema.safeParse(body);
    if (!input.success) {
      throw createError({ statusCode: 400, statusMessage: "Invalid player." });
    }

    const { userId } = input.data;
    const inCampaign = eq(campaignMemberships.campaignId, campaignId);
    await transaction
      .update(campaignMemberships)
      .set({ role: "player" })
      .where(
        and(
          inCampaign,
          eq(campaignMemberships.role, "treasurer"),
          ne(campaignMemberships.userId, userId),
        ),
      );

    const [treasurer] = await transaction
      .update(campaignMemberships)
      .set({ role: "treasurer" })
      .where(
        and(
          inCampaign,
          eq(campaignMemberships.userId, userId),
          inArray(campaignMemberships.role, ["player", "treasurer"]),
        ),
      )
      .returning({ userId: campaignMemberships.userId });

    if (!treasurer) {
      // Roll back the previous treasurer's demotion if the target is invalid.
      throw createError({
        statusCode: 400,
        statusMessage: "Choose a player in this campaign.",
      });
    }
  });

  return { ok: true };
});
