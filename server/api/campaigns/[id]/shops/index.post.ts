import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { createShopSchema } from "~~/shared/shops/schemas/shop";
import { campaignShops } from "../../../../db/schema/shops";
import { requireCampaignRole } from "../../../../utils/campaign-access";

export default defineEventHandler(async (event) => {
  const membership = await requireCampaignRole(event, ["dm"]);
  assertSameOriginJsonRequest(event);
  const input = createShopSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid shop name." });
  }

  const [shop] = await db
    .insert(campaignShops)
    .values({ campaignId: membership.campaignId, name: input.data.name })
    .returning({ id: campaignShops.id });
  return shop;
});
