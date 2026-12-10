import { z } from "zod";

export const campaignIdSchema = z.uuid();

export const createCampaignSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Enter a campaign name.")
    .max(120, "Use 120 characters or fewer."),
});

export const joinCampaignSchema = z.strictObject({ token: z.uuid() });

export const createCharacterSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Enter a character name.")
    .max(120, "Use 120 characters or fewer."),
});

export const assignTreasurerSchema = z.strictObject({
  userId: z.string().min(1).max(255),
});
