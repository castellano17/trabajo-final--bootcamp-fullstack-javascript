export type HelpfulVoteState = {
  hasVoted: boolean;
  helpfulCount: number;
};

export function toggledHelpfulVote({
  hasVoted,
  helpfulCount,
}: HelpfulVoteState): HelpfulVoteState {
  const countChange = hasVoted ? -1 : 1;
  return {
    hasVoted: !hasVoted,
    helpfulCount: Math.max(0, helpfulCount + countChange),
  };
}
