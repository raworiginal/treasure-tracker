import type { db } from "@nuxthub/db";
import { and, eq, inArray, or } from "drizzle-orm";
import type { CoinMovement, LedgerParty } from "~~/shared/campaigns/ledger";
import type { CampaignRole } from "~~/shared/campaigns/types";
import { campaignLedger } from "../db/schema/campaign-ledger";
import { campaignCharacters, campaigns } from "../db/schema/campaigns";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type CoinAccount = {
  party: Extract<LedgerParty, { kind: "character" | "purse" }>;
  balanceCopper: number;
};

const allowedRoles: Record<CoinMovement["kind"], readonly CampaignRole[]> = {
  send: ["player", "treasurer"],
  distribute: ["dm", "treasurer"],
  startingFunds: ["dm"],
  npcPayment: ["dm"],
};

export async function completeCoinMovement(
  transaction: Transaction,
  membership: { campaignId: string; userId: string; role: CampaignRole },
  input: CoinMovement,
) {
  if (!allowedRoles[input.kind].includes(membership.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Campaign role required.",
    });
  }

  const { campaignId, userId } = membership;
  const inCampaign = eq(campaignCharacters.campaignId, campaignId);
  const targetIds = input.to.kind === "character" ? [input.to.characterId] : [];
  const isOwner = eq(campaignCharacters.userId, userId);

  // Always lock the purse first when used, then characters in ID order.
  // Opposite transfers and competing debits take the same locks in the same order.
  let purse: CoinAccount | undefined;
  if (input.kind === "distribute" || input.to.kind === "purse") {
    const [campaign] = await transaction
      .select({ purseCopper: campaigns.purseCopper })
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .for("no key update");
    if (!campaign) {
      throw createError({
        statusCode: 404,
        statusMessage: "Campaign not found.",
      });
    }
    purse = { party: { kind: "purse" }, balanceCopper: campaign.purseCopper };
  }

  const targets = inArray(campaignCharacters.id, targetIds);
  const characters = await transaction
    .select()
    .from(campaignCharacters)
    .where(
      and(inCampaign, input.kind === "send" ? or(isOwner, targets) : targets),
    )
    .orderBy(campaignCharacters.id)
    .for("no key update");

  function characterAccount(
    character?: (typeof characters)[number],
  ): CoinAccount | undefined {
    if (!character) return;
    return {
      party: {
        kind: "character",
        characterId: character.id,
        name: character.name,
      },
      balanceCopper: character.balanceCopper,
    };
  }

  const to =
    input.to.kind === "purse"
      ? purse
      : characterAccount(characters.find(({ id }) => id === targetIds[0]));
  if (!to) {
    throw createError({
      statusCode: 404,
      statusMessage: "Character not found.",
    });
  }

  let from: LedgerParty;
  if (input.kind === "send" || input.kind === "distribute") {
    const source =
      input.kind === "distribute"
        ? purse
        : characterAccount(
            characters.find((character) => character.userId === userId),
          );
    if (!source) {
      throw createError({
        statusCode: 409,
        statusMessage: "Create a character to send coins.",
      });
    }
    if (
      source.party.kind === "character" &&
      to.party.kind === "character" &&
      source.party.characterId === to.party.characterId
    ) {
      throw createError({
        statusCode: 400,
        statusMessage: "Choose another character.",
      });
    }
    from = source.party;
    await changeBalance(source, -input.amountCopper);
  } else {
    from = {
      kind: "external",
      name:
        input.kind === "startingFunds" ? "Starting funds" : input.sourceName,
    };
  }

  await changeBalance(to, input.amountCopper);
  const [entry] = await transaction
    .insert(campaignLedger)
    .values({
      campaignId,
      from,
      to: to.party,
      movement: { kind: "coins", amountCopper: input.amountCopper },
      reason: input.reason || null,
    })
    .returning({ id: campaignLedger.id });
  return entry;

  async function changeBalance(account: CoinAccount, changeCopper: number) {
    const balanceCopper = account.balanceCopper + changeCopper;
    if (balanceCopper < 0) {
      throw createError({
        statusCode: 409,
        statusMessage: "Insufficient coins.",
      });
    }
    if (!Number.isSafeInteger(balanceCopper)) {
      throw createError({
        statusCode: 409,
        statusMessage:
          "Destination balance exceeds the supported copper range.",
      });
    }

    if (account.party.kind === "purse") {
      await transaction
        .update(campaigns)
        .set({ purseCopper: balanceCopper })
        .where(eq(campaigns.id, campaignId));
    } else {
      await transaction
        .update(campaignCharacters)
        .set({ balanceCopper })
        .where(
          and(inCampaign, eq(campaignCharacters.id, account.party.characterId)),
        );
    }
  }
}
