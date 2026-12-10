import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatCopper,
  formatGoldBalance,
  toCopper,
} from "../shared/campaigns/coins";

test("converts and formats exact whole copper across all denominations", () => {
  assert.equal(toCopper({ pp: 2, gp: 1, sp: 4, cp: 9 }), 2149);
  assert.equal(toCopper({ gp: 1, sp: 10, cp: 100 }), 300);
  assert.equal(toCopper({}), 0);
  assert.equal(formatCopper(0), "0 cp");
  assert.equal(formatCopper(97), "9 sp and 7 cp");
  assert.equal(formatCopper(2149), "2 pp, 1 gp, 4 sp, and 9 cp");
  assert.equal(
    toCopper({ pp: 9007199254740, gp: 9, sp: 9, cp: 1 }),
    Number.MAX_SAFE_INTEGER,
  );
  assert.equal(
    formatCopper(Number.MAX_SAFE_INTEGER),
    "9007199254740 pp, 9 gp, 9 sp, and 1 cp",
  );
});

test("formats a whole-copper balance in gold without rounding", () => {
  assert.equal(formatGoldBalance(0), "0 gp");
  assert.equal(formatGoldBalance(1), "0.01 gp");
  assert.equal(formatGoldBalance(97), "0.97 gp");
  assert.equal(formatGoldBalance(100), "1 gp");
  assert.equal(formatGoldBalance(110), "1.1 gp");
  assert.equal(
    formatGoldBalance(Number.MAX_SAFE_INTEGER),
    "90071992547409.91 gp",
  );
});

test("rejects fractional, negative and unsafe coin amounts", () => {
  for (const invalid of [-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => toCopper({ cp: invalid }), RangeError);
    assert.throws(() => formatCopper(invalid), RangeError);
    assert.throws(() => formatGoldBalance(invalid), RangeError);
  }
  assert.throws(
    () => toCopper({ gp: 1, cp: Number.MAX_SAFE_INTEGER }),
    RangeError,
  );
});
