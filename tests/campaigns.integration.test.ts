import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import postgres from "postgres";
import { retryRateLimitedSignUp } from "./helpers/campaign-auth";

// Point this at a running app backed by a disposable, migrated PostgreSQL database.
const origin = process.env.CAMPAIGN_TEST_ORIGIN;
// Set this to that same database to exercise holdings with fixture items and coins.
const databaseUrl = process.env.CAMPAIGN_TEST_DATABASE_URL;

test(
  "private campaigns, campaign-scoped roles, and character holdings",
  {
    skip: origin
      ? false
      : "Set CAMPAIGN_TEST_ORIGIN to run against a local app.",
  },
  async (t) => {
    assert.ok(origin);
    const base = new URL(origin);
    const suffix = randomUUID();
    const password = `Campaign-check-${suffix}`;

    function request(path: string, cookie = "", method = "GET", body?: object) {
      return fetch(new URL(path, base), {
        method,
        redirect: "manual",
        headers: {
          origin: base.origin,
          ...(cookie ? { cookie } : {}),
          ...(body ? { "content-type": "application/json" } : {}),
        },
        body: body && JSON.stringify(body),
      });
    }

    async function json(
      path: string,
      cookie: string,
      method?: string,
      body?: object,
    ) {
      const response = await request(path, cookie, method, body);
      assert.equal(
        response.status,
        200,
        `${method ?? "GET"} ${path}: ${response.status}`,
      );
      return response.json();
    }

    async function register(name: string) {
      const email = `${name}-${suffix}@example.com`;
      const response = await retryRateLimitedSignUp(() =>
        request("/api/auth/sign-up/email", "", "POST", {
          name,
          email,
          password,
        }),
      );
      assert.equal(response.status, 200, await response.clone().text());
      const { user } = await response.json();
      return { email, id: user.id, cookie: sessionCookie(response) };
    }

    function sessionCookie(response: Response) {
      const cookies = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0]);
      assert.ok(cookies.some((value) => value.includes("session_token=")));
      return cookies.join("; ");
    }

    const dm = await register("DM");
    const player = await register("Player");
    const outsider = await register("Outsider");
    const name = `Private campaign ${suffix}`;
    const { id } = await json("/api/campaigns", dm.cookie, "POST", {
      name: ` ${name} `,
    });
    const page = `/app/campaigns/${id}`;
    const api = `/api/campaigns/${id}`;
    const treasurer = `${api}/treasurer`;
    const characters = `${api}/characters`;
    const holdings = `${api}/holdings`;
    const detail = await json(api, dm.cookie);
    assert.equal(detail.name, name);
    assert.equal(detail.role, "dm");
    assert.match(detail.invitePath, /^\/app\/campaigns\/join\/[\da-f-]+$/);
    const token = detail.invitePath.split("/").at(-1);
    assert.notEqual(token, id);
    const dmPage = await request(page, dm.cookie);
    assert.equal(dmPage.status, 200);
    assert.equal(dmPage.headers.get("cache-control"), "private, no-store");
    assert.match(await dmPage.text(), /Copy join link/);
    assert.deepEqual(await json(holdings, dm.cookie), {
      purseCopper: 0,
      sharedInventory: [],
      characters: [],
    });
    assert.equal(
      (await request(characters, dm.cookie, "POST", { name: "DM character" }))
        .status,
      403,
    );

    const invite = await request(detail.invitePath);
    assert.equal(invite.status, 302);
    const login = new URL(invite.headers.get("location")!, origin);
    assert.equal(login.pathname, "/login");
    assert.equal(login.searchParams.get("redirect"), detail.invitePath);
    assert.equal(
      (await request("/api/campaigns/join", "", "POST", { token })).status,
      401,
    );

    const signIn = await request("/api/auth/sign-in/email", "", "POST", {
      email: player.email,
      password,
    });
    assert.equal(signIn.status, 200);
    const playerCookie = sessionCookie(signIn);
    const joinPage = await request(detail.invitePath, playerCookie);
    assert.equal(joinPage.status, 200);
    assert.match(await joinPage.text(), /Join campaign/);
    assert.deepEqual(
      await Promise.all([
        json("/api/campaigns/join", playerCookie, "POST", { token }),
        json("/api/campaigns/join", playerCookie, "POST", { token }),
      ]),
      [{ id }, { id }],
    );
    const playerDetail = await json(api, playerCookie);
    assert.equal(playerDetail.role, "player");
    assert.equal(playerDetail.invitePath, null);
    assert.equal(
      playerDetail.members.filter(
        (member: { userId: string }) => member.userId === player.id,
      ).length,
      1,
    );
    assert.equal(
      (await request(treasurer, playerCookie, "PUT", { userId: player.id }))
        .status,
      403,
    );
    const crossOrigin = await fetch(new URL(treasurer, base), {
      method: "PUT",
      headers: {
        origin: "https://other.example.com",
        cookie: dm.cookie,
        "content-type": "application/json",
      },
      body: JSON.stringify({ userId: player.id }),
    });
    assert.equal(crossOrigin.status, 403);

    const other = await json("/api/campaigns", outsider.cookie, "POST", {
      name: "Other campaign",
    });
    assert.deepEqual(await json("/api/campaigns", outsider.cookie), [
      { id: other.id, name: "Other campaign", role: "dm" },
    ]);
    const privatePage = await request(page, outsider.cookie);
    assert.equal(privatePage.status, 404);
    assert.ok(!(await privatePage.text()).includes(name));
    assert.equal((await request(api, outsider.cookie)).status, 404);
    assert.equal((await request(holdings, outsider.cookie)).status, 404);
    assert.equal((await request(holdings)).status, 401);
    const otherHoldings = `/api/campaigns/${other.id}/holdings`;
    assert.equal((await request(otherHoldings, playerCookie)).status, 404);
    assert.equal(
      (await request(characters, outsider.cookie, "POST", { name: "Intruder" }))
        .status,
      404,
    );
    assert.equal(
      (
        await request(
          `/api/campaigns/${other.id}/characters`,
          playerCookie,
          "POST",
          {
            name: "Wrong campaign",
          },
        )
      ).status,
      404,
    );
    assert.equal(
      (await request(characters, playerCookie, "POST", { name: " " })).status,
      400,
    );
    assert.equal(
      (
        await request(characters, playerCookie, "POST", {
          name: "Aria",
          userId: dm.id,
          campaignId: other.id,
        })
      ).status,
      400,
    );
    const playerPage = await request(page, playerCookie);
    assert.match(await playerPage.text(), /Create character/);
    const creations = await Promise.all([
      request(characters, playerCookie, "POST", { name: " Aria " }),
      request(characters, playerCookie, "POST", { name: " Aria " }),
    ]);
    assert.deepEqual(creations.map(({ status }) => status).sort(), [200, 409]);
    const created = await creations.find(({ ok }) => ok)!.json();
    const character = {
      id: created.id,
      name: "Aria",
      playerName: "Player",
      balanceCopper: 0,
      inventory: [],
    };
    assert.deepEqual(await json(holdings, dm.cookie), {
      purseCopper: 0,
      sharedInventory: [],
      characters: [{ ...character, isOwn: false }],
    });
    assert.deepEqual((await json(holdings, playerCookie)).characters, [
      { ...character, isOwn: true },
    ]);
    const holdingsPage = await request(page, playerCookie);
    const holdingsHtml = await holdingsPage.text();
    assert.match(holdingsHtml, /Party purse/);
    assert.match(holdingsHtml, /Shared inventory/);
    assert.match(holdingsHtml, /Your character/);
    assert.match(holdingsHtml, /Balance: 0 cp/);
    assert.match(holdingsHtml, /Inventory is empty/);
    assert.doesNotMatch(holdingsHtml, /Create character/);
    assert.equal(
      (await request(treasurer, outsider.cookie, "PUT", { userId: player.id }))
        .status,
      404,
    );
    assert.equal(
      (await request(`/api/campaigns/${other.id}`, dm.cookie)).status,
      404,
    );
    assert.equal(
      (
        await request(
          `/api/campaigns/${other.id}/treasurer`,
          dm.cookie,
          "PUT",
          { userId: player.id },
        )
      ).status,
      404,
    );

    assert.equal(
      (await request(treasurer, dm.cookie, "PUT", { userId: dm.id })).status,
      400,
    );
    await json(treasurer, dm.cookie, "PUT", { userId: player.id });
    assert.equal(
      (await request(treasurer, dm.cookie, "PUT", { userId: outsider.id }))
        .status,
      400,
    );
    await json("/api/campaigns/join", playerCookie, "POST", { token });
    await json("/api/campaigns/join", dm.cookie, "POST", { token });
    assert.equal((await json(api, dm.cookie)).role, "dm");
    const promoted = await json(api, playerCookie);
    assert.equal(promoted.role, "treasurer");
    assert.equal(promoted.members.length, 2);
    assert.equal(
      (await request(characters, playerCookie, "POST", { name: "Second" }))
        .status,
      409,
    );
    assert.equal(
      (await request(treasurer, playerCookie, "PUT", { userId: dm.id })).status,
      403,
    );

    await json("/api/campaigns/join", outsider.cookie, "POST", { token });
    await Promise.all([
      json(treasurer, dm.cookie, "PUT", { userId: outsider.id }),
      json(treasurer, dm.cookie, "PUT", { userId: player.id }),
    ]);
    const after = await json(api, dm.cookie);
    assert.deepEqual(
      after.members.map((member: { role: string }) => member.role).sort(),
      ["dm", "player", "treasurer"],
    );
    assert.equal(
      (await json(`/api/campaigns/${other.id}`, outsider.cookie)).role,
      "dm",
    );
    await json(treasurer, dm.cookie, "PUT", { userId: outsider.id });
    const second = await json(characters, outsider.cookie, "POST", {
      name: "Borin",
    });
    assert.deepEqual(
      (await json(holdings, playerCookie)).characters.map(
        ({ id, isOwn }: { id: string; isOwn: boolean }) => ({ id, isOwn }),
      ),
      [
        { id: created.id, isOwn: true },
        { id: second.id, isOwn: false },
      ],
    );
    assert.deepEqual(
      (await json(otherHoldings, outsider.cookie)).characters,
      [],
    );

    await t.test(
      "displays persisted holdings and rejects cross-campaign item locations",
      {
        skip:
          !databaseUrl && "Set CAMPAIGN_TEST_DATABASE_URL to seed holdings.",
      },
      async () => {
        assert.ok(databaseUrl);
        const sql = postgres(databaseUrl);
        try {
          await assert.rejects(
            async () => {
              await sql`
                INSERT INTO campaign_items (campaign_id, character_id, name)
                VALUES (${other.id}, ${created.id}, 'Misplaced item')
              `;
            },
            {
              code: "23503",
              constraint_name: "campaign_items_character_location_fk",
            },
          );
          await sql`
            UPDATE campaign_characters SET balance_copper = 97
            WHERE campaign_id = ${id} AND id = ${created.id}
          `;
          await sql`
            UPDATE campaigns SET purse_copper = 1000 WHERE id = ${id}
          `;
          const [personalItem] = await sql`
            INSERT INTO campaign_items (campaign_id, character_id, name, description)
            VALUES (${id}, ${created.id}, 'Silver dagger', 'With a leather sheath')
            RETURNING id, name, description
          `;
          const [sharedItem] = await sql`
            INSERT INTO campaign_items (campaign_id, name)
            VALUES (${id}, 'Climbing rope')
            RETURNING id, name, description
          `;

          const populated = await json(holdings, dm.cookie);
          assert.equal(populated.purseCopper, 1000);
          assert.deepEqual(populated.sharedInventory, [sharedItem]);
          assert.deepEqual(populated.characters[0], {
            ...character,
            balanceCopper: 97,
            inventory: [personalItem],
            isOwn: false,
          });
          assert.equal(populated.characters[1].id, second.id);
          assert.equal(populated.characters[1].balanceCopper, 0);
          assert.deepEqual(populated.characters[1].inventory, []);
          const playerHoldings = await json(holdings, playerCookie);
          assert.deepEqual(playerHoldings, {
            ...populated,
            characters: [
              { ...populated.characters[0], isOwn: true },
              populated.characters[1],
            ],
          });

          // A member of both campaigns still only sees the requested campaign.
          assert.deepEqual(
            await json(
              `${otherHoldings}?characterId=${created.id}&itemId=${personalItem.id}`,
              outsider.cookie,
            ),
            { purseCopper: 0, sharedInventory: [], characters: [] },
          );
          const response = await request(page, playerCookie);
          assert.equal(response.status, 200);
          const html = await response.text();
          assert.match(html, /Balance: 9 sp and 7 cp/);
          assert.match(html, /Party purse<\/h3>\s*<p[^>]*>1 pp<\/p>/);
          assert.match(html, /Silver dagger/);
          assert.match(html, /Climbing rope/);
        } finally {
          await sql.end();
        }
      },
    );
  },
);
