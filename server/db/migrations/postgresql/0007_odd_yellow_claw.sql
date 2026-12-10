CREATE TABLE "campaign_shops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shop_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"price_copper" bigint NOT NULL,
	"stock" integer NOT NULL,
	CONSTRAINT "shop_listings_price_copper_range" CHECK ("shop_listings"."price_copper" BETWEEN 0 AND 9007199254740991),
	CONSTRAINT "shop_listings_stock_nonnegative" CHECK ("shop_listings"."stock" >= 0)
);
--> statement-breakpoint
ALTER TABLE "campaign_shops" ADD CONSTRAINT "campaign_shops_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop_listings" ADD CONSTRAINT "shop_listings_shop_id_campaign_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."campaign_shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_shops_campaign_id_idx" ON "campaign_shops" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "shop_listings_shop_id_idx" ON "shop_listings" USING btree ("shop_id");