import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { and, eq } from "drizzle-orm";
import type { H3Event } from "h3";
import { shopIdSchema, shopListingSchema } from "~~/shared/shops/schemas/shop";
import { campaignShops } from "../db/schema/shops";
import { requireCampaignRole } from "./campaign-access";

export async function readShopListingWrite(event: H3Event) {
  const membership = await requireCampaignRole(event, ["dm"]);
  assertSameOriginJsonRequest(event);

  const shopId = shopIdSchema.safeParse(getRouterParam(event, "shopId"));
  if (!shopId.success) {
    throw createError({ statusCode: 404, statusMessage: "Shop not found." });
  }
  const [shop] = await db
    .select({ id: campaignShops.id })
    .from(campaignShops)
    .where(
      and(
        eq(campaignShops.id, shopId.data),
        eq(campaignShops.campaignId, membership.campaignId),
      ),
    );
  if (!shop) {
    throw createError({ statusCode: 404, statusMessage: "Shop not found." });
  }

  const input = shopListingSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid shop listing.",
    });
  }
  return {
    ...input.data,
    description: input.data.description ?? "",
    shopId: shop.id,
  };
}
