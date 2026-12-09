import { user } from "#auth/schema";
import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { campaignRoles } from "~~/shared/campaigns/types";

export const campaignRole = pgEnum("campaign_role", campaignRoles);

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  inviteToken: uuid("invite_token").defaultRandom().notNull().unique(),
});

export const campaignMemberships = pgTable(
  "campaign_memberships",
  {
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: campaignRole("role").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.campaignId, table.userId] }),
    index("campaign_memberships_user_id_idx").on(table.userId),
    uniqueIndex("campaign_memberships_leadership_idx")
      .on(table.campaignId, table.role)
      .where(sql`${table.role} IN ('dm', 'treasurer')`),
  ],
);
