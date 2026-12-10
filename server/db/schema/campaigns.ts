import { user } from "#auth/schema";
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { campaignRoles } from "~~/shared/campaigns/types";

export const campaignRole = pgEnum("campaign_role", campaignRoles);

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    inviteToken: uuid("invite_token").defaultRandom().notNull().unique(),
    purseCopper: bigint("purse_copper", { mode: "number" })
      .default(0)
      .notNull(),
  },
  (table) => [
    check(
      "campaigns_purse_copper_range",
      sql`${table.purseCopper} BETWEEN 0 AND 9007199254740991`,
    ),
  ],
);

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

export const campaignCharacters = pgTable(
  "campaign_characters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    // Keep party holdings if the player deletes their account.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    balanceCopper: bigint("balance_copper", { mode: "number" })
      .default(0)
      .notNull(),
  },
  (table) => [
    unique("campaign_characters_membership_unique").on(
      table.campaignId,
      table.userId,
    ),
    unique("campaign_characters_location_unique").on(
      table.campaignId,
      table.id,
    ),
    check(
      "campaign_characters_balance_copper_range",
      sql`${table.balanceCopper} BETWEEN 0 AND 9007199254740991`,
    ),
  ],
);

export const campaignItems = pgTable(
  "campaign_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    // A null character ID places the item in this campaign's shared inventory.
    characterId: uuid("character_id"),
    name: text("name").notNull(),
    description: text("description"),
  },
  (table) => [
    foreignKey({
      name: "campaign_items_character_location_fk",
      columns: [table.campaignId, table.characterId],
      foreignColumns: [campaignCharacters.campaignId, campaignCharacters.id],
    }),
    index("campaign_items_location_idx").on(
      table.campaignId,
      table.characterId,
    ),
  ],
);
