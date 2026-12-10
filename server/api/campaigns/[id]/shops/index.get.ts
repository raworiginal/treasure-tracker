import { db } from "@nuxthub/db";
import { eq } from "drizzle-orm";
import type { CampaignShop, ShopCatalog } from "~~/shared/shops/types";
import { campaigns } from "../../../../db/schema/campaigns";
import { campaignShops, shopListings } from "../../../../db/schema/shops";
import { requireCampaignMembership } from "../../../../utils/campaign-access";

export default defineEventHandler(async (event): Promise<ShopCatalog> => {
  const membership = await requireCampaignMembership(event);
  const rows = await db
    .select({
      campaignName: campaigns.name,
      shop: { id: campaignShops.id, name: campaignShops.name },
      listing: {
        id: shopListings.id,
        name: shopListings.name,
        description: shopListings.description,
        priceCopper: shopListings.priceCopper,
        stock: shopListings.stock,
      },
    })
    .from(campaigns)
    .leftJoin(campaignShops, eq(campaignShops.campaignId, campaigns.id))
    .leftJoin(shopListings, eq(shopListings.shopId, campaignShops.id))
    .where(eq(campaigns.id, membership.campaignId))
    .orderBy(
      campaignShops.name,
      campaignShops.id,
      shopListings.name,
      shopListings.id,
    );

  const [campaign] = rows;
  if (!campaign) {
    throw createError({
      statusCode: 404,
      statusMessage: "Campaign not found.",
    });
  }

  const shops = new Map<string, CampaignShop>();
  for (const { shop, listing } of rows) {
    if (!shop) continue;

    let entry = shops.get(shop.id);
    if (!entry) {
      entry = { ...shop, listings: [] };
      shops.set(shop.id, entry);
    }
    if (listing) entry.listings.push(listing);
  }

  return {
    campaignName: campaign.campaignName,
    canManage: membership.role === "dm",
    shops: [...shops.values()],
  };
});
