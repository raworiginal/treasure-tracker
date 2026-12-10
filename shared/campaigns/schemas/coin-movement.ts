import { z } from "zod";
import { campaignIdSchema } from "./campaign";

const characterDestination = z.strictObject({
  kind: z.literal("character"),
  characterId: campaignIdSchema,
});
const destination = z.discriminatedUnion("kind", [
  characterDestination,
  z.strictObject({ kind: z.literal("purse") }),
]);
const movementFields = {
  amountCopper: z.int().positive(),
  reason: z.string().trim().max(500).optional(),
};

export const coinMovementSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...movementFields,
    kind: z.literal("send"),
    to: destination,
  }),
  z.strictObject({
    ...movementFields,
    kind: z.literal("distribute"),
    to: characterDestination,
  }),
  z.strictObject({
    ...movementFields,
    kind: z.literal("startingFunds"),
    to: destination,
  }),
  z.strictObject({
    ...movementFields,
    kind: z.literal("npcPayment"),
    sourceName: z.string().trim().min(1).max(120),
    to: destination,
  }),
]);
