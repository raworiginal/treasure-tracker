const copperPerCoin = { pp: 1000, gp: 100, sp: 10, cp: 1 } as const;
const denominations = ["pp", "gp", "sp", "cp"] as const;

type CoinCounts = Partial<Record<(typeof denominations)[number], number>>;

export function toCopper(coins: CoinCounts): number {
  let total = 0;
  for (const denomination of denominations) {
    const count = coins[denomination] ?? 0;
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`Invalid ${denomination} coin count.`);
    }
    total += count * copperPerCoin[denomination];
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Coin total exceeds the supported copper range.");
  }
  return total;
}

const coinList = new Intl.ListFormat("en", { type: "conjunction" });

export function formatCopper(copper: number): string {
  if (!Number.isSafeInteger(copper) || copper < 0) {
    throw new RangeError("Expected a nonnegative whole-copper amount.");
  }

  const parts: string[] = [];
  let remaining = copper;
  for (const denomination of denominations) {
    const value = copperPerCoin[denomination];
    const remainder = remaining % value;
    const count = (remaining - remainder) / value;
    if (count > 0) parts.push(`${count} ${denomination}`);
    remaining = remainder;
  }
  return parts.length ? coinList.format(parts) : "0 cp";
}
