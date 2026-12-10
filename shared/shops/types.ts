import type { z } from "zod";
import type { createShopSchema, shopListingSchema } from "./schemas/shop";

export type CreateShopInput = z.output<typeof createShopSchema>;
export type ShopListingInput = z.output<typeof shopListingSchema>;

export type ShopListing = {
  id: string;
  name: string;
  description: string;
  priceCopper: number;
  stock: number;
};

export type CampaignShop = {
  id: string;
  name: string;
  listings: ShopListing[];
};

export type ShopCatalog = {
  campaignName: string;
  canManage: boolean;
  shops: CampaignShop[];
};
