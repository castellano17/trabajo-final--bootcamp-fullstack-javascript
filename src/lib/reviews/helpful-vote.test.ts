import { describe, expect, it } from "vitest";

import { toggledHelpfulVote } from "@/lib/reviews/helpful-vote";

describe("toggledHelpfulVote", () => {
  it("marking a review as helpful adds 1 to its counter", () => {
    expect(toggledHelpfulVote({ hasVoted: false, helpfulCount: 0 })).toEqual({
      hasVoted: true,
      helpfulCount: 1,
    });
  });

  it("tapping the button again removes the vote and subtracts 1", () => {
    expect(toggledHelpfulVote({ hasVoted: true, helpfulCount: 1 })).toEqual({
      hasVoted: false,
      helpfulCount: 0,
    });
  });

  it("the counter never goes below 0", () => {
    expect(toggledHelpfulVote({ hasVoted: true, helpfulCount: 0 })).toEqual({
      hasVoted: false,
      helpfulCount: 0,
    });
  });
});
