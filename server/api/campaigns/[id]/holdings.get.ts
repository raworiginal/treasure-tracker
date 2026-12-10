import { user } from "#auth/schema";
import { db } from "@nuxthub/db";
import { eq } from "drizzle-orm";
import type {
  CampaignHoldings,
  HoldingItem,
} from "~~/shared/campaigns/holdings";
import {
  campaignCharacters,
  campaignItems,
  campaigns,
} from "../../../db/schema/campaigns";
import { requireCampaignMembership } from "../../../utils/campaign-access";

export default defineEventHandler(async (event): Promise<CampaignHoldings> => {
  const membership = await requireCampaignMembership(event);
  const campaignId = membership.campaignId;
  // Render balances and inventories from the same committed snapshot.
  const [[campaign], characters, items] = await db.transaction(
    (transaction) =>
      Promise.all([
        transaction
          .select({ purseCopper: campaigns.purseCopper })
          .from(campaigns)
          .where(eq(campaigns.id, campaignId)),
        transaction
          .select({
            id: campaignCharacters.id,
            name: campaignCharacters.name,
            playerName: user.name,
            userId: campaignCharacters.userId,
            balanceCopper: campaignCharacters.balanceCopper,
          })
          .from(campaignCharacters)
          .leftJoin(user, eq(campaignCharacters.userId, user.id))
          .where(eq(campaignCharacters.campaignId, campaignId))
          .orderBy(campaignCharacters.name, campaignCharacters.id),
        transaction
          .select({
            id: campaignItems.id,
            name: campaignItems.name,
            description: campaignItems.description,
            characterId: campaignItems.characterId,
          })
          .from(campaignItems)
          .where(eq(campaignItems.campaignId, campaignId))
          .orderBy(campaignItems.name, campaignItems.id),
      ]),
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );

  if (!campaign) {
    throw createError({
      statusCode: 404,
      statusMessage: "Campaign not found.",
    });
  }

  const sharedInventory: HoldingItem[] = [];
  const characterInventories = new Map<string, HoldingItem[]>();
  for (const { characterId, ...item } of items) {
    if (characterId === null) {
      sharedInventory.push(item);
      continue;
    }

    const inventory = characterInventories.get(characterId);
    if (inventory) {
      inventory.push(item);
    } else {
      characterInventories.set(characterId, [item]);
    }
  }

  return {
    purseCopper: campaign.purseCopper,
    sharedInventory,
    characters: characters.map(({ userId, ...character }) => ({
      ...character,
      isOwn: userId === membership.userId,
      inventory: characterInventories.get(character.id) ?? [],
    })),
  };
});
