import type { z } from "zod";
import type { coinMovementSchema } from "./schemas/coin-movement";

export type CoinMovement = z.output<typeof coinMovementSchema>;

// Keep display names with the completed movement so later edits to campaign
// holdings don't change how past activity reads.
export type LedgerParty =
  | { kind: "character"; characterId: string; name: string }
  | { kind: "purse" }
  | { kind: "sharedInventory" }
  | { kind: "external"; name: string };

export type LedgerMovement =
  | { kind: "coins"; amountCopper: number }
  | {
      kind: "items";
      items: { itemId: string; name: string; quantity: number }[];
    };

export type LedgerEntry = {
  id: string;
  from: LedgerParty;
  to: LedgerParty;
  movement: LedgerMovement;
  reason: string | null;
  completedAt: string;
};
