import type { CampaignRole } from "~~/shared/campaigns/types";

export const campaignRoleLabels = {
  dm: "DM",
  player: "Player",
  treasurer: "Treasurer",
} satisfies Record<CampaignRole, string>;
