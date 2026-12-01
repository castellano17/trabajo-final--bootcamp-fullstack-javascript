import { CommentItem } from "@/components/comments/comment-item";
import { Skeleton } from "@/components/ui/skeleton";
import { listReviewComments, type ReviewComment } from "@/lib/comments/queries";

const skeletonCommentCount = 2;

type CommentListProps = {
  comments: ReviewComment[];
  canManageOwnComments?: boolean;
};

export function CommentList({
  comments,
  canManageOwnComments = false,
}: CommentListProps) {
  return (
    <ul className="grid gap-4">
      {comments.map((comment) => (
        <li key={comment.id}>
          <CommentItem comment={comment} canManage={canManageOwnComments} />
        </li>
      ))}
    </ul>
  );
}

export async function ReviewComments({ reviewId }: { reviewId: string }) {
  const comments = await listReviewComments(reviewId);
  if (comments.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed bg-card px-4 py-8 text-center text-muted-foreground">
        Todavía no hay comentarios.
      </p>
    );
  }
  return <CommentList comments={comments} canManageOwnComments />;
}

export function CommentListSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-4">
      {Array.from({ length: skeletonCommentCount }, (_, index) => (
        <div key={index} className="flex gap-3">
          <Skeleton className="size-6 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
