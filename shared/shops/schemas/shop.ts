import { z } from "zod";

export const shopIdSchema = z.uuid();
export const shopListingIdSchema = z.uuid();

export const createShopSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter a shop name.").max(120),
});

export const shopListingSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter an item name.").max(120),
  description: z.string().trim().max(2000).optional(),
  priceCopper: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  stock: z.number().int().min(0).max(2_147_483_647),
});
