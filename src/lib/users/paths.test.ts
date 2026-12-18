import { describe, expect, it } from "vitest";

import { usersPagePath } from "@/lib/users/paths";

describe("usersPagePath", () => {
  it("leaves the first page without a query", () => {
    expect(
      usersPagePath({ role: undefined, search: undefined, page: 2 }, 1),
    ).toBe("/usuarios");
  });

  it("keeps the filters when changing page", () => {
    expect(
      usersPagePath({ role: "moderator", search: "Ana Luz", page: 1 }, 2),
    ).toBe("/usuarios?q=Ana+Luz&rol=moderator&pagina=2");
  });
});
