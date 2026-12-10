import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { LedgerMovement, LedgerParty } from "~~/shared/campaigns/ledger";
import { campaigns } from "./campaigns";

export const campaignLedger = pgTable(
  "campaign_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    from: jsonb("source").$type<LedgerParty>().notNull(),
    to: jsonb("destination").$type<LedgerParty>().notNull(),
    movement: jsonb("movement").$type<LedgerMovement>().notNull(),
    reason: text("reason"),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .default(sql`clock_timestamp()`)
      .notNull(),
  },
  (table) => [
    index("campaign_ledger_history_idx").on(
      table.campaignId,
      table.completedAt.desc(),
      table.id.desc(),
    ),
  ],
);
