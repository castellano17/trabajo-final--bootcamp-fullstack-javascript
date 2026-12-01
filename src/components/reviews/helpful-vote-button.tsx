"use client";

import { ThumbsUp } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { toggleHelpfulVote } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { FormStatusMessage } from "@/components/forms/form-status-message";
import { Button } from "@/components/ui/button";
import { type FormState, initialFormState } from "@/lib/forms/form-state";
import { toggledHelpfulVote } from "@/lib/reviews/helpful-vote";
import { failedVoteMessage } from "@/lib/reviews/messages";

type HelpfulVoteButtonProps = {
  reviewId: string;
  hasVoted: boolean;
  helpfulCount: number;
};

async function saveVote(
  reviewId: string,
  hasVoted: boolean,
): Promise<FormState> {
  try {
    return await toggleHelpfulVote(reviewId, hasVoted);
  } catch {
    return { status: "error", message: failedVoteMessage };
  }
}

export function HelpfulVoteButton({
  reviewId,
  hasVoted,
  helpfulCount,
}: HelpfulVoteButtonProps) {
  const [vote, setOptimisticVote] = useOptimistic({ hasVoted, helpfulCount });
  const [voteState, setVoteState] = useState<FormState>(initialFormState);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (isPending) {
      return;
    }
    startTransition(async () => {
      setVoteState(initialFormState);
      setOptimisticVote(toggledHelpfulVote(vote));
      const result = await saveVote(reviewId, vote.hasVoted);
      if (result.status === "error") {
        setVoteState(result);
      }
    });
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Button
        type="button"
        size="sm"
        variant={vote.hasVoted ? "secondary" : "outline"}
        aria-pressed={vote.hasVoted}
        onClick={handleClick}
      >
        <ThumbsUp
          data-icon="inline-start"
          aria-hidden="true"
          className={vote.hasVoted ? "fill-current" : undefined}
        />
        Útil ({vote.helpfulCount})
      </Button>
      <FormStatusMessage state={voteState} />
    </div>
  );
}
