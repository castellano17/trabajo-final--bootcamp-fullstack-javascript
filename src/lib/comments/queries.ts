import type { QueryData, SupabaseClient } from "@supabase/supabase-js";

import { getCurrentUser } from "@/lib/auth/session";
import { publicStorageUrl } from "@/lib/images/public-url";
import { avatarBucket } from "@/lib/profile/avatar-config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export const commentColumns =
  "id, user_id, body, created_at, updated_at, author:profiles!comments_user_id_fkey(display_name, avatar_url)";

function commentsQuery(supabase: SupabaseClient<Database>) {
  return supabase.from("comments").select(commentColumns);
}

type CommentRow = QueryData<ReturnType<typeof commentsQuery>>[number];

function wasEdited(createdAt: string, updatedAt: string): boolean {
  return new Date(updatedAt).getTime() > new Date(createdAt).getTime();
}

export function toReviewComment(
  supabase: SupabaseClient<Database>,
  comment: CommentRow,
  currentUserId: string | undefined,
) {
  return {
    id: comment.id,
    body: comment.body,
    createdAt: comment.created_at,
    isEdited: wasEdited(comment.created_at, comment.updated_at),
    isOwn: comment.user_id === currentUserId,
    author: {
      userId: comment.user_id,
      displayName: comment.author.display_name,
      avatarUrl: publicStorageUrl(
        supabase,
        avatarBucket,
        comment.author.avatar_url,
      ),
    },
  };
}

export type ReviewComment = ReturnType<typeof toReviewComment>;

export async function listReviewComments(
  reviewId: string,
): Promise<ReviewComment[]> {
  const [supabase, currentUser] = await Promise.all([
    createSupabaseServerClient(),
    getCurrentUser(),
  ]);
  const { data, error } = await commentsQuery(supabase)
    .eq("review_id", reviewId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) {
    throw new Error(`Could not list comments: ${error.code}`);
  }

  return data.map((comment) =>
    toReviewComment(supabase, comment, currentUser?.id),
  );
}
