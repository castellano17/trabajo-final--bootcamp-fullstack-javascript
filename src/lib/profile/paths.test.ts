import { describe, expect, it } from "vitest";

import { publicProfilePath } from "@/lib/profile/paths";

describe("profile paths", () => {
  it("every public profile lives under /usuarios/<id>", () => {
    expect(publicProfilePath("a0000000-0000-0000-0000-000000000001")).toBe(
      "/usuarios/a0000000-0000-0000-0000-000000000001",
    );
  });
});
