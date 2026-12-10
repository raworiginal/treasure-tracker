import { db } from "@nuxthub/db";
import { shopListings } from "../../../../../../db/schema/shops";
import { readShopListingWrite } from "../../../../../../utils/shop-listings";

export default defineEventHandler(async (event) => {
  const input = await readShopListingWrite(event);
  const [listing] = await db
    .insert(shopListings)
    .values(input)
    .returning({ id: shopListings.id });
  return listing;
});
