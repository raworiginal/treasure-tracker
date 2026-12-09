CREATE TYPE "public"."campaign_role" AS ENUM('dm', 'player', 'treasurer');--> statement-breakpoint
CREATE TABLE "campaign_memberships" (
	"campaign_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "campaign_role" NOT NULL,
	CONSTRAINT "campaign_memberships_campaign_id_user_id_pk" PRIMARY KEY("campaign_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"invite_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	CONSTRAINT "campaigns_invite_token_unique" UNIQUE("invite_token")
);
--> statement-breakpoint
ALTER TABLE "campaign_memberships" ADD CONSTRAINT "campaign_memberships_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_memberships" ADD CONSTRAINT "campaign_memberships_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_memberships_user_id_idx" ON "campaign_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "campaign_memberships_leadership_idx" ON "campaign_memberships" USING btree ("campaign_id","role") WHERE "campaign_memberships"."role" IN ('dm', 'treasurer');