import { describe, expect, it } from "vitest";

import { userSearchMaxLength } from "@/lib/users/config";
import { roleChangeSchema, userFiltersSchema } from "@/lib/users/schemas";

const userId = "a0000000-0000-0000-0000-000000000001";

describe("roleChangeSchema", () => {
  it("accepts a known role for a valid user id", () => {
    expect(
      roleChangeSchema.safeParse({ userId, newRole: "moderator" }).success,
    ).toBe(true);
  });

  it("rejects unknown roles and malformed ids", () => {
    expect(
      roleChangeSchema.safeParse({ userId, newRole: "owner" }).success,
    ).toBe(false);
    expect(
      roleChangeSchema.safeParse({ userId: "1", newRole: "user" }).success,
    ).toBe(false);
  });
});

describe("userFiltersSchema", () => {
  it("falls back to the first page without filters", () => {
    expect(
      userFiltersSchema.parse({ rol: "owner", q: "  ", pagina: "0" }),
    ).toEqual({ role: undefined, search: undefined, page: 1 });
  });

  it("reads the role, the trimmed search and the page", () => {
    expect(
      userFiltersSchema.parse({
        rol: "moderator",
        q: ` ${"a".repeat(userSearchMaxLength + 5)} `,
        pagina: "2",
      }),
    ).toEqual({
      role: "moderator",
      search: "a".repeat(userSearchMaxLength),
      page: 2,
    });
  });
});
