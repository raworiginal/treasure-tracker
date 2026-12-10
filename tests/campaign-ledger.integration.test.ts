import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import postgres from "postgres";
import { formatCopper } from "../shared/campaigns/coins";
import type { CampaignHoldings } from "../shared/campaigns/holdings";
import type { LedgerEntry } from "../shared/campaigns/ledger";
import { retryRateLimitedSignUp } from "./helpers/campaign-auth";

// Use a running app and a disposable, migrated PostgreSQL database.
const origin = process.env.CAMPAIGN_TEST_ORIGIN;
const databaseUrl = process.env.CAMPAIGN_TEST_DATABASE_URL;

test(
  "campaign ledger, direct transfers, purse movements, and external credits",
  {
    skip: origin
      ? false
      : "Set CAMPAIGN_TEST_ORIGIN to run against a local app.",
  },
  async (t) => {
    assert.ok(origin);
    const base = new URL(origin);
    const suffix = randomUUID();

    function request(
      path: string,
      cookie: string,
      method = "GET",
      body?: object,
    ) {
      return fetch(new URL(path, base), {
        method,
        headers: {
          origin: base.origin,
          cookie,
          ...(body && { "content-type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
    }

    async function json<T>(
      path: string,
      cookie: string,
      method?: string,
      body?: object,
    ): Promise<T> {
      const response = await request(path, cookie, method, body);
      assert.equal(
        response.status,
        200,
        `${method ?? "GET"} ${path}: ${await response.clone().text()}`,
      );
      return response.json();
    }

    async function register(name: string) {
      const response = await retryRateLimitedSignUp(() =>
        request("/api/auth/sign-up/email", "", "POST", {
          name,
          email: `${name}-${suffix}@example.com`,
          password: `Campaign-check-${suffix}`,
        }),
      );
      assert.equal(response.status, 200, await response.clone().text());
      const { user } = await response.json();
      const cookie = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
      assert.match(cookie, /session_token=/);
      return { userId: user.id as string, cookie };
    }

    async function createCampaign(name: string, cookie: string) {
      const { id } = await json<{ id: string }>(
        "/api/campaigns",
        cookie,
        "POST",
        { name },
      );
      const api = `/api/campaigns/${id}`;
      const { invitePath } = await json<{ invitePath: string }>(api, cookie);
      return { api, id, token: invitePath.split("/").at(-1) };
    }

    async function joinAndCreateCharacter(
      api: string,
      token: string | undefined,
      cookie: string,
      name: string,
    ) {
      await json("/api/campaigns/join", cookie, "POST", { token });
      const { id } = await json<{ id: string }>(
        `${api}/characters`,
        cookie,
        "POST",
        { name },
      );
      return { kind: "character", characterId: id } as const;
    }

    const dm = await register("DM");
    const alice = await register("Alice");
    const bob = await register("Bob");
    const outsider = await register("Outsider");
    const guest = await register("Guest");
    const campaign = await createCampaign("The party", dm.cookie);
    const other = await createCampaign("Other party", outsider.cookie);
    const { api, id, token } = campaign;
    const aliceCharacter = await joinAndCreateCharacter(
      api,
      token,
      alice.cookie,
      "Aria",
    );
    const bobCharacter = await joinAndCreateCharacter(
      api,
      token,
      bob.cookie,
      "Bram",
    );
    const foreignCharacter = await joinAndCreateCharacter(
      other.api,
      other.token,
      alice.cookie,
      "Other Aria",
    );
    await json("/api/campaigns/join", guest.cookie, "POST", { token });

    const ledger = `${api}/ledger`;
    const move = `${api}/coin-movements`;
    const purse = { kind: "purse" };
    const start = {
      kind: "startingFunds",
      to: aliceCharacter,
      amountCopper: 100,
    };
    const send = {
      kind: "send",
      to: bobCharacter,
      amountCopper: 3,
      reason: "  Torches  ",
    };
    const distribute = {
      kind: "distribute",
      to: bobCharacter,
      amountCopper: 3,
    };
    const payment = {
      kind: "npcPayment",
      sourceName: "  Innkeeper  ",
      to: purse,
      amountCopper: 10,
    };
    const holdings = () =>
      json<CampaignHoldings>(`${api}/holdings`, alice.cookie);
    const history = () => json<LedgerEntry[]>(ledger, bob.cookie);
    async function balances() {
      const { purseCopper, characters } = await holdings();
      return [
        purseCopper,
        characters.find(({ id }) => id === aliceCharacter.characterId)
          ?.balanceCopper,
        characters.find(({ id }) => id === bobCharacter.characterId)
          ?.balanceCopper,
      ];
    }

    await t.test(
      "membership, role, owner, campaign scope, and amount validation",
      async () => {
        assert.equal((await request(ledger, "")).status, 401);
        assert.equal((await request(ledger, outsider.cookie)).status, 404);
        assert.equal(
          (await request(move, outsider.cookie, "POST", send)).status,
          404,
        );
        assert.equal(
          (await request(move, alice.cookie, "POST", start)).status,
          403,
        );
        assert.equal(
          (await request(move, alice.cookie, "POST", payment)).status,
          403,
        );
        assert.equal(
          (await request(move, alice.cookie, "POST", distribute)).status,
          403,
        );
        assert.equal(
          (await request(move, dm.cookie, "POST", send)).status,
          403,
        );
        assert.equal(
          (await request(move, guest.cookie, "POST", send)).status,
          409,
        );
        assert.equal(
          (
            await request(move, alice.cookie, "POST", {
              ...send,
              from: bobCharacter,
            })
          ).status,
          400,
        );
        assert.equal(
          (
            await request(move, alice.cookie, "POST", {
              ...send,
              to: aliceCharacter,
            })
          ).status,
          400,
        );
        assert.equal(
          (
            await request(move, dm.cookie, "POST", {
              ...start,
              to: foreignCharacter,
            })
          ).status,
          404,
        );
        assert.equal(
          (
            await request(move, alice.cookie, "POST", {
              ...send,
              to: foreignCharacter,
            })
          ).status,
          404,
        );
        assert.equal(
          (
            await request(move, dm.cookie, "POST", {
              ...payment,
              sourceName: " ",
            })
          ).status,
          400,
        );
        for (const amountCopper of [
          0,
          -1,
          0.1,
          "3",
          Number.MAX_SAFE_INTEGER + 1,
        ]) {
          assert.equal(
            (await request(move, dm.cookie, "POST", { ...start, amountCopper }))
              .status,
            400,
          );
        }
        assert.deepEqual(await balances(), [0, 0, 0]);
        assert.deepEqual(await history(), []);
        assert.deepEqual(
          await json(`${other.api}/ledger`, outsider.cookie),
          [],
        );
      },
    );

    await t.test(
      "exact change and completed history visible to every member",
      async () => {
        const initial = await json<{ id: string }>(
          move,
          dm.cookie,
          "POST",
          start,
        );
        const transfer = await json<{ id: string }>(
          move,
          alice.cookie,
          "POST",
          send,
        );
        assert.deepEqual(await balances(), [0, 97, 3]);
        assert.equal(formatCopper(97), "9 sp and 7 cp");
        const entries = await history();
        assert.deepEqual(
          entries.map(({ id }) => id),
          [transfer.id, initial.id],
        );
        const [torches, funds] = entries;
        assert.deepEqual(torches.from, { ...aliceCharacter, name: "Aria" });
        assert.deepEqual(torches.to, { ...bobCharacter, name: "Bram" });
        assert.deepEqual(torches.movement, { kind: "coins", amountCopper: 3 });
        assert.equal(torches.reason, "Torches");
        assert.ok(Number.isFinite(Date.parse(torches.completedAt)));
        assert.deepEqual(funds.from, {
          kind: "external",
          name: "Starting funds",
        });
        assert.deepEqual(await json(ledger, guest.cookie), entries);
        assert.deepEqual(await json(ledger, dm.cookie), entries);
        const page = await request(`/app/campaigns/${id}`, bob.cookie);
        assert.equal(page.status, 200);
        assert.match(
          await page.text(),
          /Balance: 0\.97 gp[\s\S]*Campaign history[\s\S]*Torches/,
        );
      },
    );

    await t.test(
      "player deposits, DM credits, DM and treasurer distributions",
      async () => {
        await json(move, alice.cookie, "POST", {
          ...send,
          to: purse,
          amountCopper: 7,
        });
        await json(move, dm.cookie, "POST", payment);
        await json(move, dm.cookie, "POST", distribute);
        assert.equal(
          (await request(move, bob.cookie, "POST", distribute)).status,
          403,
        );
        await json(`${api}/treasurer`, dm.cookie, "PUT", {
          userId: bob.userId,
        });
        await json(move, bob.cookie, "POST", {
          ...distribute,
          to: aliceCharacter,
          amountCopper: 4,
        });
        assert.equal(
          (await request(move, bob.cookie, "POST", payment)).status,
          403,
        );
        assert.deepEqual(await balances(), [10, 94, 6]);
        const entries = await history();
        assert.equal(entries.length, 6);
        assert.deepEqual(entries[2].from, {
          kind: "external",
          name: "Innkeeper",
        });
        assert.deepEqual(entries[2].to, purse);
      },
    );

    await t.test(
      "racing purse debits and racing personal debits cannot overdraw",
      async () => {
        const competingDistributions = await Promise.all([
          request(move, dm.cookie, "POST", {
            ...distribute,
            to: aliceCharacter,
            amountCopper: 7,
          }),
          request(move, bob.cookie, "POST", {
            ...distribute,
            to: aliceCharacter,
            amountCopper: 7,
          }),
        ]);
        assert.deepEqual(
          competingDistributions.map(({ status }) => status).sort(),
          [200, 409],
        );
        assert.deepEqual(await balances(), [3, 101, 6]);
        const competingTransfers = await Promise.all([
          request(move, alice.cookie, "POST", { ...send, amountCopper: 60 }),
          request(move, alice.cookie, "POST", { ...send, amountCopper: 60 }),
        ]);
        assert.deepEqual(
          competingTransfers.map(({ status }) => status).sort(),
          [200, 409],
        );
        assert.deepEqual(await balances(), [3, 41, 66]);
        assert.equal((await history()).length, 8);
      },
    );

    await t.test(
      "failure leaves balances and history intact, including after a debit",
      async () => {
        const before = await history();
        assert.equal(
          (
            await request(move, alice.cookie, "POST", {
              ...send,
              amountCopper: 42,
            })
          ).status,
          409,
        );
        assert.deepEqual(await balances(), [3, 41, 66]);
        assert.deepEqual(await history(), before);
        await json(move, dm.cookie, "POST", {
          ...start,
          to: bobCharacter,
          amountCopper: Number.MAX_SAFE_INTEGER - 66,
        });
        const fundedHistory = await history();
        assert.equal(
          (await request(move, alice.cookie, "POST", send)).status,
          409,
        );
        assert.deepEqual(await balances(), [3, 41, Number.MAX_SAFE_INTEGER]);
        assert.deepEqual(await history(), fundedHistory);
      },
    );

    await t.test(
      "the same history model and view display completed item activity",
      { skip: !databaseUrl },
      async () => {
        const sql = postgres(databaseUrl!);
        const movement = {
          kind: "items",
          items: [{ itemId: randomUUID(), name: "Moonstone", quantity: 2 }],
        };
        try {
          await sql`
          INSERT INTO campaign_ledger (campaign_id, source, destination, movement)
          VALUES (${id}, ${sql.json({ kind: "sharedInventory" })},
                  ${sql.json({ ...bobCharacter, name: "Bram" })}, ${sql.json(movement)})
        `;
          assert.deepEqual((await history())[0].movement, movement);
          const page = await request(`/app/campaigns/${id}`, bob.cookie);
          assert.match(await page.text(), /2 × Moonstone/);
        } finally {
          await sql.end();
        }
      },
    );
  },
);
