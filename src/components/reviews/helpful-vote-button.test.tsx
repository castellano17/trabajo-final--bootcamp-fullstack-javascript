import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { toggleHelpfulVote } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { HelpfulVoteButton } from "@/components/reviews/helpful-vote-button";
import type { FormState } from "@/lib/forms/form-state";

vi.mock("@/app/lugares/[slug]/resenas/[id]/actions", () => ({
  toggleHelpfulVote: vi.fn(),
}));

const reviewId = "9f769dcf-3487-4575-9fc2-04ca05ca867a";
const failedVoteMessage = "No pudimos guardar tu voto. Inténtalo de nuevo.";

type VoteOutcome = {
  settle: (
    finishVote: (state: FormState) => void,
    failVote: () => void,
  ) => void;
};

const voteFailures: [string, VoteOutcome][] = [
  [
    "the server answers with an error",
    {
      settle: (finishVote) =>
        finishVote({ status: "error", message: failedVoteMessage }),
    },
  ],
  [
    "the request never reaches the server",
    { settle: (_finishVote, failVote) => failVote() },
  ],
];

describe("HelpfulVoteButton", () => {
  it.each(voteFailures)(
    "when saving the vote fails because %s, the button and the counter go back and a message appears",
    async (_failure, { settle }) => {
      let finishVote: (state: FormState) => void = () => {};
      let failVote: () => void = () => {};
      vi.mocked(toggleHelpfulVote).mockReturnValue(
        new Promise((resolve, reject) => {
          finishVote = resolve;
          failVote = () => reject(new TypeError("Failed to fetch"));
        }),
      );
      render(
        <HelpfulVoteButton
          reviewId={reviewId}
          hasVoted={false}
          helpfulCount={2}
        />,
      );

      await userEvent.click(screen.getByRole("button", { name: "Útil (2)" }));
      const pressedButton = screen.getByRole("button", { name: "Útil (3)" });
      expect(pressedButton.getAttribute("aria-pressed")).toBe("true");

      await act(async () => settle(finishVote, failVote));

      const restoredButton = screen.getByRole("button", { name: "Útil (2)" });
      expect(restoredButton.getAttribute("aria-pressed")).toBe("false");
      expect(screen.getByRole("alert").textContent).toBe(failedVoteMessage);
      expect(toggleHelpfulVote).toHaveBeenCalledWith(reviewId, false);
    },
  );
});
