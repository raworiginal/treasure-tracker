import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { CampaignDetail } from "../shared/campaigns/types";
import type { ShopCatalog } from "../shared/shops/types";

// Point this at a running app backed by a disposable, migrated PostgreSQL database.
const origin = process.env.SHOP_TEST_ORIGIN;

test(
  "DM manages listings and campaign members browse current stock",
  { skip: !origin && "Set SHOP_TEST_ORIGIN to run against a local app." },
  async () => {
    assert.ok(origin);
    const base = new URL(origin);
    const suffix = randomUUID();

    function request(
      path: string,
      cookie = "",
      method = "GET",
      body?: object,
      requestOrigin = base.origin,
    ) {
      return fetch(new URL(path, base), {
        method,
        redirect: "manual",
        headers: {
          origin: requestOrigin,
          ...(cookie ? { cookie } : {}),
          ...(body ? { "content-type": "application/json" } : {}),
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
      assert.equal(response.status, 200, await response.clone().text());
      return response.json();
    }

    async function register(name: string) {
      const response = await request("/api/auth/sign-up/email", "", "POST", {
        name,
        email: `${name}-${suffix}@example.com`,
        password: `Shop-check-${suffix}`,
      });
      assert.equal(response.status, 200, await response.clone().text());
      const cookie = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
      assert.match(cookie, /session_token=/);
      return { cookie, userId: (await response.json()).user.id };
    }

    async function join(campaignApi: string, dm: string, member: string) {
      const { invitePath } = await json<CampaignDetail>(campaignApi, dm);
      assert.ok(invitePath);
      await json("/api/campaigns/join", member, "POST", {
        token: invitePath.split("/").at(-1),
      });
    }

    const { cookie: dm } = await register("DM");
    const { cookie: player, userId } = await register("Player");
    const { cookie: outsider } = await register("Outsider");
    const { id } = await json<{ id: string }>("/api/campaigns", dm, "POST", {
      name: "Shops campaign",
    });
    const campaign = `/api/campaigns/${id}`;
    const shops = `${campaign}/shops`;
    const page = `/app/campaigns/shops/${id}`;
    await join(campaign, dm, player);

    assert.deepEqual(await json<ShopCatalog>(shops, dm), {
      campaignName: "Shops campaign",
      canManage: true,
      shops: [],
    });
    assert.equal((await request(shops)).status, 401);
    assert.equal((await request(shops, outsider)).status, 404);
    assert.equal((await request(page, outsider)).status, 404);
    const campaignPage = await request(`/app/campaigns/${id}`, player);
    assert.ok((await campaignPage.text()).includes(`href="${page}"`));

    const shopName = { name: " Smithy " };
    assert.equal((await request(shops, player, "POST", shopName)).status, 403);
    assert.equal(
      (await request(shops, outsider, "POST", shopName)).status,
      404,
    );
    assert.equal(
      (await request(shops, dm, "POST", shopName, "https://other.example.com"))
        .status,
      403,
    );
    assert.equal((await request(shops, dm, "POST", { name: " " })).status, 400);
    const shop = await json<{ id: string }>(shops, dm, "POST", shopName);
    const emptyShop = await json<{ id: string }>(shops, dm, "POST", {
      name: "Empty shop",
    });
    const listings = `${shops}/${shop.id}/listings`;
    const item = {
      name: "Silver dagger",
      description: "Includes a leather sheath",
      priceCopper: 1137,
      stock: 3,
    };
    assert.equal((await request(listings, player, "POST", item)).status, 403);
    assert.equal((await request(listings, outsider, "POST", item)).status, 404);
    for (const priceCopper of [-1, 0.1, "100", Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(
        (await request(listings, dm, "POST", { ...item, priceCopper })).status,
        400,
      );
    }
    for (const stock of [-1, 1.5, "1", 2_147_483_648]) {
      assert.equal(
        (await request(listings, dm, "POST", { ...item, stock })).status,
        400,
      );
    }
    const listing = await json<{ id: string }>(listings, dm, "POST", item);
    const listingApi = `${listings}/${listing.id}`;
    const playerCatalog = await json<ShopCatalog>(shops, player);
    assert.deepEqual(playerCatalog, {
      campaignName: "Shops campaign",
      canManage: false,
      shops: [
        { ...emptyShop, name: "Empty shop", listings: [] },
        { ...shop, name: "Smithy", listings: [{ ...listing, ...item }] },
      ],
    });
    const dmPage = await request(page, dm);
    assert.equal(dmPage.status, 200);
    assert.match(
      await dmPage.text(),
      /Create shop.*Add listing.*Edit listing/s,
    );
    const playerPage = await request(page, player);
    assert.equal(playerPage.status, 200);
    assert.equal(playerPage.headers.get("cache-control"), "private, no-store");
    const inStockHtml = await playerPage.text();
    assert.match(inStockHtml, /Silver dagger/);
    assert.match(inStockHtml, /Includes a leather sheath/);
    assert.match(inStockHtml, /List price: 1 pp, 1 gp, 3 sp, and 7 cp/);
    assert.match(inStockHtml, /Current stock: 3/);
    assert.doesNotMatch(
      inStockHtml,
      /Sold out|Create shop|Add listing|Edit listing/,
    );

    const updated = { ...item, description: "", priceCopper: 0, stock: 0 };
    assert.equal(
      (await request(listingApi, player, "PUT", updated)).status,
      403,
    );
    assert.equal(
      (await request(listingApi, outsider, "PUT", updated)).status,
      404,
    );
    await json(`${campaign}/treasurer`, dm, "PUT", { userId });
    assert.equal(
      (await request(listingApi, player, "PUT", updated)).status,
      403,
    );
    assert.equal((await request(listings, player, "POST", item)).status, 403);
    assert.equal(
      (await request(listingApi, dm, "PUT", { ...updated, stock: -1 })).status,
      400,
    );
    assert.equal(
      (
        await request(
          `${shops}/${emptyShop.id}/listings/${listing.id}`,
          dm,
          "PUT",
          updated,
        )
      ).status,
      404,
    );

    const other = await json<{ id: string }>(
      "/api/campaigns",
      outsider,
      "POST",
      {
        name: "Other campaign",
      },
    );
    const otherCampaign = `/api/campaigns/${other.id}`;
    const otherShops = `${otherCampaign}/shops`;
    const otherShop = await json<{ id: string }>(otherShops, outsider, "POST", {
      name: "Other smithy",
    });
    await join(campaign, dm, outsider);
    assert.deepEqual((await json<ShopCatalog>(otherShops, outsider)).shops, [
      { ...otherShop, name: "Other smithy", listings: [] },
    ]);
    assert.equal(
      (
        await request(
          `${otherShops}/${shop.id}/listings`,
          outsider,
          "POST",
          item,
        )
      ).status,
      404,
    );
    assert.equal(
      (
        await request(
          `${otherShops}/${otherShop.id}/listings/${listing.id}`,
          outsider,
          "PUT",
          updated,
        )
      ).status,
      404,
    );
    assert.equal((await request(otherShops, player)).status, 404);

    assert.deepEqual(await json<ShopCatalog>(shops, player), playerCatalog);
    assert.deepEqual(await json(listingApi, dm, "PUT", updated), listing);
    const updatedCatalog = await json<ShopCatalog>(shops, player);
    assert.deepEqual(updatedCatalog.shops[1]?.listings, [
      { ...listing, ...updated },
    ]);
    const soldOutHtml = await (await request(page, player)).text();
    assert.match(soldOutHtml, /List price: 0 cp/);
    assert.match(soldOutHtml, /Current stock: 0/);
    assert.match(soldOutHtml, /Sold out/);

    const restocked = {
      ...updated,
      priceCopper: Number.MAX_SAFE_INTEGER,
      stock: 1,
    };
    await json(listingApi, dm, "PUT", restocked);
    assert.deepEqual(
      (await json<ShopCatalog>(shops, player)).shops[1]?.listings,
      [{ ...listing, ...restocked }],
    );
    assert.doesNotMatch(await (await request(page, player)).text(), /Sold out/);
  },
);
