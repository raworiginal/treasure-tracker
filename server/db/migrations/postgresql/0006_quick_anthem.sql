CREATE TABLE "campaign_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"source" jsonb NOT NULL,
	"destination" jsonb NOT NULL,
	"movement" jsonb NOT NULL,
	"reason" text,
	"completed_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaign_ledger" ADD CONSTRAINT "campaign_ledger_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_ledger_history_idx" ON "campaign_ledger" USING btree ("campaign_id","completed_at" DESC NULLS LAST,"id" DESC NULLS LAST);