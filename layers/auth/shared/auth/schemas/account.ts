import { z } from "zod";

const nonBlankIdentifierSchema = z
  .string()
  .refine((value) => value.trim().length > 0);

export const unlinkAccountBodySchema = z.object({
  accountId: nonBlankIdentifierSchema,
});

export const revokeAccountSessionBodySchema = z.object({
  sessionId: nonBlankIdentifierSchema,
});
