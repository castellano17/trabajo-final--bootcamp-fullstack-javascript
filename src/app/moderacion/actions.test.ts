import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  dismissReviewReports,
  hideReportedReview,
  restoreReview,
} from "@/app/moderacion/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: vi.fn(),
  isModerator: (user: { role: string } | null) =>
    user?.role === "moderator" || user?.role === "admin",
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const reviewId = "9f769dcf-3487-4575-9fc2-04ca05ca867a";

const moderationActions = [
  ["hideReportedReview", () => hideReportedReview(reviewId)],
  ["dismissReviewReports", () => dismissReviewReports(reviewId)],
  ["restoreReview", () => restoreReview(reviewId)],
] as const;

describe("moderation actions", () => {
  beforeEach(() => {
    vi.mocked(createSupabaseServerClient).mockClear();
  });

  it.each(moderationActions)(
    "%s rejects a signed-in user without the moderator role before touching the database",
    async (_actionName, runAction) => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: "a0000000-0000-0000-0000-000000000001",
        displayName: "Usuaria Demo",
        avatarUrl: null,
        role: "user",
      });

      const result = await runAction();

      expect(result).toEqual(expect.objectContaining({ status: "error" }));
      expect(createSupabaseServerClient).not.toHaveBeenCalled();
    },
  );

  it.each(moderationActions)(
    "%s rejects a visitor without a session before touching the database",
    async (_actionName, runAction) => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const result = await runAction();

      expect(result).toEqual(expect.objectContaining({ status: "error" }));
      expect(createSupabaseServerClient).not.toHaveBeenCalled();
    },
  );
});
