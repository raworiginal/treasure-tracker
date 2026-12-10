export type HoldingItem = {
  id: string;
  name: string;
  description: string | null;
};

export type CampaignHoldings = {
  purseCopper: number;
  sharedInventory: HoldingItem[];
  characters: {
    id: string;
    name: string;
    playerName: string | null;
    isOwn: boolean;
    balanceCopper: number;
    inventory: HoldingItem[];
  }[];
};
