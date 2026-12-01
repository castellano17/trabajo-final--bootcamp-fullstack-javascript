import { cache } from "react";

import { publicStorageUrl } from "@/lib/images/public-url";
import { placeCategories } from "@/lib/places/categories";
import { avatarBucket } from "@/lib/profile/avatar-config";
import {
  profileRecentReviewsLimit,
  topReviewersCount,
} from "@/lib/profile/badge-config";
import type { ProfileReviewStats } from "@/lib/profile/badges";
import { profileIdSchema } from "@/lib/profile/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

function toCategoryCounts(value: Json): ProfileReviewStats["categoryCounts"] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    placeCategories.flatMap((category) => {
      const count = value[category];
      return typeof count === "number" ? [[category, count]] : [];
    }),
  );
}

export const getPublicProfile = cache(async (userId: string) => {
  if (!profileIdSchema.safeParse(userId).success) {
    return null;
  }
  const supabase = await createSupabaseServerClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load profile: ${error.code}`);
  }
  if (!profile) {
    return null;
  }

  const { data: statsRows, error: statsError } = await supabase.rpc(
    "profile_review_stats",
    { target_user_id: userId },
  );
  if (statsError) {
    throw new Error(`Could not load profile stats: ${statsError.code}`);
  }
  const [stats] = statsRows;
  return {
    id: profile.id,
    displayName: profile.display_name,
    avatarUrl: publicStorageUrl(supabase, avatarBucket, profile.avatar_url),
    memberSince: profile.created_at,
    stats: {
      reviewCount: stats?.review_count ?? 0,
      helpfulCount: stats?.helpful_count ?? 0,
      photoCount: stats?.photo_count ?? 0,
      categoryCounts: stats ? toCategoryCounts(stats.category_counts) : {},
    } satisfies ProfileReviewStats,
  };
});

export type PublicProfile = NonNullable<
  Awaited<ReturnType<typeof getPublicProfile>>
>;

export async function getProfileReviews(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, body, created_at, place:places(slug, name)")
    .eq("user_id", userId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(profileRecentReviewsLimit);
  if (error) {
    throw new Error(`Could not load profile reviews: ${error.code}`);
  }
  return data.map((review) => ({
    id: review.id,
    rating: review.rating,
    body: review.body,
    createdAt: review.created_at,
    place: { slug: review.place.slug, name: review.place.name },
  }));
}

export type ProfileReview = Awaited<
  ReturnType<typeof getProfileReviews>
>[number];

export type TopReviewer = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  reviewCount: number;
  helpfulCount: number;
};

export async function getTopReviewers(): Promise<TopReviewer[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("top_reviewers", {
    result_limit: topReviewersCount,
  });
  if (error) {
    throw new Error(`Could not load top reviewers: ${error.code}`);
  }
  return data.map((reviewer) => ({
    userId: reviewer.user_id,
    displayName: reviewer.display_name,
    avatarUrl: publicStorageUrl(supabase, avatarBucket, reviewer.avatar_url),
    reviewCount: reviewer.review_count,
    helpfulCount: reviewer.helpful_count,
  }));
}
