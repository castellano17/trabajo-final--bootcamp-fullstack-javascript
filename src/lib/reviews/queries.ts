import type { QueryData, SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/session";
import { commentPreviewCount } from "@/lib/comments/config";
import { commentColumns, toReviewComment } from "@/lib/comments/queries";
import { publicStorageUrl } from "@/lib/images/public-url";
import { avatarBucket } from "@/lib/profile/avatar-config";
import { reviewPhotoBucket } from "@/lib/reviews/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export const getOwnReview = cache(async (placeId: string) => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, rating, body, is_hidden, photos:review_photos(id, storage_path, created_at)",
    )
    .eq("place_id", placeId)
    .eq("user_id", currentUser.id)
    .order("created_at", { referencedTable: "photos", ascending: true })
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load own review: ${error.code}`);
  }
  if (!data) {
    return null;
  }

  return {
    id: data.id,
    rating: data.rating,
    body: data.body,
    isHidden: data.is_hidden,
    photos: data.photos.map((photo) => ({
      id: photo.id,
      storagePath: photo.storage_path,
      url: publicStorageUrl(supabase, reviewPhotoBucket, photo.storage_path),
    })),
  };
});

export type OwnReview = NonNullable<Awaited<ReturnType<typeof getOwnReview>>>;

const reviewSummaryColumns =
  `id, user_id, rating, body, created_at, is_hidden, helpful_count, comment_count, author:profiles!reviews_user_id_fkey(display_name, avatar_url), photos:review_photos(id, storage_path, created_at), recentComments:comments(${commentColumns})` as const;

export function reviewSummariesQuery(supabase: SupabaseClient<Database>) {
  return supabase
    .from("reviews")
    .select(reviewSummaryColumns)
    .order("created_at", { referencedTable: "photos", ascending: true })
    .order("created_at", {
      referencedTable: "recentComments",
      ascending: false,
    })
    .order("id", { referencedTable: "recentComments", ascending: false })
    .limit(commentPreviewCount, { referencedTable: "recentComments" });
}

type ReviewSummaryRow = QueryData<
  ReturnType<typeof reviewSummariesQuery>
>[number];

export function toReviewSummary(
  supabase: SupabaseClient<Database>,
  review: ReviewSummaryRow,
  currentUserId: string | undefined,
) {
  return {
    id: review.id,
    rating: review.rating,
    body: review.body,
    createdAt: review.created_at,
    isHidden: review.is_hidden,
    isOwn: review.user_id === currentUserId,
    helpfulCount: review.helpful_count,
    commentCount: review.comment_count,
    author: {
      userId: review.user_id,
      displayName: review.author.display_name,
      avatarUrl: publicStorageUrl(
        supabase,
        avatarBucket,
        review.author.avatar_url,
      ),
    },
    photos: review.photos.map((photo) => ({
      id: photo.id,
      url: publicStorageUrl(supabase, reviewPhotoBucket, photo.storage_path),
    })),
    recentComments: review.recentComments
      .map((comment) => toReviewComment(supabase, comment, currentUserId))
      .reverse(),
  };
}

export type ReviewSummary = ReturnType<typeof toReviewSummary>;

export const getReviewDetail = cache(
  async (placeId: string, reviewId: string): Promise<ReviewSummary | null> => {
    const [supabase, currentUser] = await Promise.all([
      createSupabaseServerClient(),
      getCurrentUser(),
    ]);
    const { data, error } = await reviewSummariesQuery(supabase)
      .eq("id", reviewId)
      .eq("place_id", placeId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not load review: ${error.code}`);
    }
    return data ? toReviewSummary(supabase, data, currentUser?.id) : null;
  },
);

export async function listOwnHelpfulVotes(
  reviewIds: string[],
): Promise<string[]> {
  const currentUser = await getCurrentUser();
  if (!currentUser || reviewIds.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("review_votes")
    .select("review_id")
    .eq("user_id", currentUser.id)
    .in("review_id", reviewIds);
  if (error) {
    throw new Error(`Could not list own helpful votes: ${error.code}`);
  }
  return data.map((vote) => vote.review_id);
}
