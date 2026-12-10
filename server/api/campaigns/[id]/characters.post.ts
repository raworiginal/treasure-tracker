import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { createCharacterSchema } from "~~/shared/campaigns/schemas/campaign";
import { campaignCharacters } from "../../../db/schema/campaigns";
import { requireCampaignRole } from "../../../utils/campaign-access";

export default defineEventHandler(async (event) => {
  const membership = await requireCampaignRole(event, ["player", "treasurer"]);
  assertSameOriginJsonRequest(event);
  const input = createCharacterSchema.safeParse(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid character name.",
    });
  }

  const [character] = await db
    .insert(campaignCharacters)
    .values({
      campaignId: membership.campaignId,
      userId: membership.userId,
      name: input.data.name,
    })
    .onConflictDoNothing({
      target: [campaignCharacters.campaignId, campaignCharacters.userId],
    })
    .returning({ id: campaignCharacters.id });

  if (!character) {
    throw createError({
      statusCode: 409,
      statusMessage: "You already have a character in this campaign.",
    });
  }
  return character;
});
