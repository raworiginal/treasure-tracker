import assert from "node:assert/strict";
import test from "node:test";
import { adminUsersPaginationQuerySchema } from "../layers/auth/app/schemas/admin-users-query";

test("admin user pagination parses valid URL values and caps the page size", () => {
  assert.deepEqual(
    adminUsersPaginationQuerySchema.parse({ limit: "25", offset: "100" }),
    { limit: 25, offset: 100 },
  );
  assert.deepEqual(
    adminUsersPaginationQuerySchema.parse({ limit: "500", offset: "0" }),
    { limit: 50, offset: 0 },
  );
});

test("admin user pagination defaults blank and repeated malformed values", () => {
  for (const query of [
    {},
    { limit: "", offset: "" },
    { limit: "   ", offset: " 2 " },
    { limit: ["10", "25"], offset: ["1", "2"] },
    { limit: "1e2", offset: "0x10" },
    { limit: "1.5", offset: "-1" },
    { limit: "9007199254740992", offset: "9007199254740992" },
  ]) {
    assert.deepEqual(adminUsersPaginationQuerySchema.parse(query), {
      limit: 10,
      offset: 0,
    });
  }
});

test("admin user pagination falls back per field while preserving a valid value", () => {
  assert.deepEqual(
    adminUsersPaginationQuerySchema.parse({ limit: ["10", "25"], offset: "7" }),
    { limit: 10, offset: 7 },
  );
  assert.deepEqual(
    adminUsersPaginationQuerySchema.parse({ limit: "0", offset: "" }),
    { limit: 1, offset: 0 },
  );
});
