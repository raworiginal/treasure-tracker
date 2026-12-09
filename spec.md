# Treasure Tracker

Treasure Tracker helps a Dungeons & Dragons party answer two questions at the
table: **Who took that item?** and **Who can actually pay?** The MVP succeeds
when the DM and treasurer can distribute loot, reconcile balances, and complete
a group purchase without maintaining a parallel spreadsheet.

## MVP

### Campaigns and visibility

- The DM creates a campaign, shares a join link, and can designate a player as
  treasurer. Each player signs in and creates one named character.
- Each character has an item inventory and a coin balance. Each campaign has a
  shared item inventory (such as a wagon or bag of holding) and a separate party
  purse.
- All campaign members can see character inventories and balances, shared
  holdings, and the campaign's completed transaction history.

### Treasure drops

- The DM creates a drop by entering coins and items manually. Players can
  express interest in items; the DM resolves competing requests and confirms the
  final awards.
- The DM can settle a drop while players are absent. Their characters can still
  receive loot, and unclaimed items can go to the shared inventory.
- The app can split coins equally down to the copper. If the split leaves a
  remainder, the DM chooses one character to receive it before settling.
- Settlement updates the affected balances and inventories together and records
  the awards in campaign history.
- Players can correct a mistaken item award by sending the item to the intended
  recipient. The DM can also move or remove an item, with the change recorded in
  campaign history.

### Transfers and ledger

Coin transactions use **From**, **To**, **Amount**, and **For**. NPCs can be
sources or destinations without having tracked balances.

| Action | MVP rule |
| --- | --- |
| Send your own item or coins to another character | Any player, without DM approval |
| Deposit your own coins into the party purse | Any player, without DM approval |
| Move coins from the party purse to a character | DM or treasurer, without further approval |
| Pay a shop or NPC from personal funds or the party purse | Any player can propose it; the DM approves it |
| Record starting funds or incoming NPC payments | DM |

Balances are precise to the copper: **1 pp = 10 gp, 1 gp = 10 sp, and
1 sp = 10 cp.** Change is automatic. A character with 1 gp can pay 3 cp and
have 9 sp and 7 cp left. Payments and transfers cannot overdraw a tracked balance.
The history shows what moved, who sent and received it, when it happened, and
any recorded reason.

### Shops and group purchases

- The DM creates shops and enters items, list prices, and stock. Players can
  browse, propose purchases, and offer items they own for sale.
- A purchase specifies the recipient and how much comes from each contributing
  character and the party purse. Players can agree to their contributions
  verbally. **DM approval is the only in-app confirmation required.**
- The DM can apply a positive or negative percentage adjustment to a purchase or
  sale. The adjustment applies to that deal and leaves the list price unchanged.
  Round the final price up to the nearest copper: 100.1 cp becomes 101 cp;
  100 cp stays 100 cp.
- Pending purchases do not reserve coins or stock. At approval, the app checks
  that the item is still in stock, the contributions cover the final price
  exactly, and each funding source can cover its contribution. If any check
  fails, nothing moves. If approval succeeds, all balances, stock, and item
  delivery update together.
- For a sale, the DM sets the base offer and can apply a percentage adjustment.
  At approval, the item must still belong to the seller. Approval credits the
  seller and removes the item from their inventory together. A sold item does
  not automatically enter shop stock.

## MVP acceptance checks

- **Loot:** The DM splits 1 gp among three characters. The chosen character
  gets 34 cp, and the other two get 33 cp each. The DM awards a sword to an
  absent player's character and puts an unclaimed item in the wagon. Everyone
  in the campaign can see the outcome in history.
- **Group purchase:** A 125 gp sword gets a 20% discount. Two players agree
  verbally to pay 60 gp and 20 gp, and the party purse covers 20 gp. If a
  contributor spends their share before approval, the purchase fails with no
  partial changes. Once funding is valid and the DM approves, the sword is
  delivered, stock decreases by one, and all three balances reflect what they
  paid.
- **Purse:** A player deposits coins without approval. The treasurer can
  distribute those coins to a character directly. Paying an NPC from the purse
  still requires DM approval.
- **Sale:** The DM approves a sale with a percentage adjustment that produces
  a price of 100.1 cp. The seller receives 101 cp, the item leaves their
  inventory, and shop stock does not change.

## Stretch goals

- **Configurable campaign funds:** Separate balances only, fully shared funds,
  or separate balances plus a party purse.
- **Roll20 inventory sync:** Sync a character's inventory with their Roll20
  character sheet.
- **Built-in item catalog:** Choose items from a catalog when creating drops
  or stocking shops.
- **Random hoard generation:** Generate a treasure hoard from a coin-value
  budget.

## First playtest

Check whether DM approval for each shop and NPC payment is quick enough to use
during a session.
