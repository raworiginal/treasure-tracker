import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { campaigns } from "./campaigns";

export const campaignShops = pgTable(
  "campaign_shops",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
  },
  (table) => [index("campaign_shops_campaign_id_idx").on(table.campaignId)],
);

export const shopListings = pgTable(
  "shop_listings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => campaignShops.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    priceCopper: bigint("price_copper", { mode: "number" }).notNull(),
    stock: integer("stock").notNull(),
  },
  (table) => [
    index("shop_listings_shop_id_idx").on(table.shopId),
    check(
      "shop_listings_price_copper_range",
      sql`${table.priceCopper} BETWEEN 0 AND 9007199254740991`,
    ),
    check("shop_listings_stock_nonnegative", sql`${table.stock} >= 0`),
  ],
);
