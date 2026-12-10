import { db } from "@nuxthub/db";
import { and, eq } from "drizzle-orm";
import { shopListingIdSchema } from "~~/shared/shops/schemas/shop";
import { shopListings } from "../../../../../../db/schema/shops";
import { readShopListingWrite } from "../../../../../../utils/shop-listings";

export default defineEventHandler(async (event) => {
  const { shopId, ...input } = await readShopListingWrite(event);
  const listingId = shopListingIdSchema.safeParse(
    getRouterParam(event, "listingId"),
  );
  if (!listingId.success) {
    throw createError({ statusCode: 404, statusMessage: "Listing not found." });
  }

  const [listing] = await db
    .update(shopListings)
    .set(input)
    .where(
      and(eq(shopListings.id, listingId.data), eq(shopListings.shopId, shopId)),
    )
    .returning({ id: shopListings.id });
  if (!listing) {
    throw createError({ statusCode: 404, statusMessage: "Listing not found." });
  }
  return listing;
});
