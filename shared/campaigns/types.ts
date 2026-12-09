export const campaignRoles = ["dm", "player", "treasurer"] as const;
export type CampaignRole = (typeof campaignRoles)[number];

export type CampaignDetail = {
  id: string;
  name: string;
  role: CampaignRole;
  invitePath: string | null;
  members: { userId: string; name: string; role: CampaignRole }[];
};
