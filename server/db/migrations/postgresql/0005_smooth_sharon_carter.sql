CREATE TABLE "campaign_characters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"balance_copper" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "campaign_characters_membership_unique" UNIQUE("campaign_id","user_id"),
	CONSTRAINT "campaign_characters_location_unique" UNIQUE("campaign_id","id"),
	CONSTRAINT "campaign_characters_balance_copper_range" CHECK ("campaign_characters"."balance_copper" BETWEEN 0 AND 9007199254740991)
);
--> statement-breakpoint
CREATE TABLE "campaign_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"character_id" uuid,
	"name" text NOT NULL,
	"description" text
);
--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "purse_copper" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "campaign_characters" ADD CONSTRAINT "campaign_characters_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_characters" ADD CONSTRAINT "campaign_characters_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_items" ADD CONSTRAINT "campaign_items_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_items" ADD CONSTRAINT "campaign_items_character_location_fk" FOREIGN KEY ("campaign_id","character_id") REFERENCES "public"."campaign_characters"("campaign_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_items_location_idx" ON "campaign_items" USING btree ("campaign_id","character_id");--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_purse_copper_range" CHECK ("campaigns"."purse_copper" BETWEEN 0 AND 9007199254740991);