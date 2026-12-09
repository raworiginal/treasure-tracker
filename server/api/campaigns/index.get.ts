import { db } from "@nuxthub/db";
import { eq } from "drizzle-orm";
import { campaignMemberships, campaigns } from "../../db/schema/campaigns";

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event);

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      role: campaignMemberships.role,
    })
    .from(campaignMemberships)
    .innerJoin(campaigns, eq(campaigns.id, campaignMemberships.campaignId))
    .where(eq(campaignMemberships.userId, user.id))
    .orderBy(campaigns.name, campaigns.id);
});
