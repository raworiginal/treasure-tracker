import assert from "node:assert/strict";
import test from "node:test";
import {
  revokeAccountSessionBodySchema,
  unlinkAccountBodySchema,
} from "../layers/auth/shared/auth/schemas/account";

test("account unlink body accepts a linked account ID", () => {
  assert.deepEqual(unlinkAccountBodySchema.parse({ accountId: "account-1" }), {
    accountId: "account-1",
  });
});

test("account unlink body rejects missing, blank, and non-string IDs", () => {
  for (const body of [
    {},
    { accountId: "" },
    { accountId: "   " },
    { accountId: 1 },
    null,
    ["account-1"],
  ]) {
    assert.equal(unlinkAccountBodySchema.safeParse(body).success, false);
  }
});

test("session revoke body accepts a session ID", () => {
  assert.deepEqual(
    revokeAccountSessionBodySchema.parse({ sessionId: "session-1" }),
    { sessionId: "session-1" },
  );
});

test("session revoke body rejects missing, blank, and non-string IDs", () => {
  for (const body of [
    {},
    { sessionId: "" },
    { sessionId: "   " },
    { sessionId: 1 },
    null,
    ["session-1"],
  ]) {
    assert.equal(revokeAccountSessionBodySchema.safeParse(body).success, false);
  }
});
