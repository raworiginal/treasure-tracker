import { assertSameOriginAdminRequest as assertSameOriginJsonRequest } from "#layers/auth/server/utils/admin-request";
import { db } from "@nuxthub/db";
import { coinMovementSchema } from "~~/shared/campaigns/schemas/coin-movement";
import { requireCampaignMembership } from "../../../utils/campaign-access";
import { completeCoinMovement } from "../../../utils/campaign-coin-movement";

export default defineEventHandler(async (event) => {
  // Resolve the session before taking a transaction connection.
  await requireUserSession(event);
  assertSameOriginJsonRequest(event);
  const body: unknown = await readBody(event);

  return db.transaction(async (transaction) => {
    const membership = await requireCampaignMembership(event, transaction);
    const input = coinMovementSchema.safeParse(body);
    if (!input.success) {
      throw createError({
        statusCode: 400,
        statusMessage: "Invalid coin movement.",
      });
    }
    return completeCoinMovement(transaction, membership, input.data);
  });
});
