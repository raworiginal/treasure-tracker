import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

// Point this at a running app backed by a disposable, migrated PostgreSQL database.
const origin = process.env.CAMPAIGN_TEST_ORIGIN;

test(
  "private campaigns, idempotent invitations and campaign-scoped roles",
  {
    skip: origin
      ? false
      : "Set CAMPAIGN_TEST_ORIGIN to run against a local app.",
  },
  async () => {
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
      const response = await request("/api/auth/sign-up/email", "", "POST", {
        name,
        email,
        password,
      });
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
  },
);
