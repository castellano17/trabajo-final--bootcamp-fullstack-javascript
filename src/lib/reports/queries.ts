import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/session";
import {
  groupReportsByReview,
  type ReportedReview,
} from "@/lib/reports/group-reports";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function listOwnReportedReviewIds(
  reviewIds: string[],
): Promise<string[]> {
  const currentUser = await getCurrentUser();
  if (!currentUser || reviewIds.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select("review_id")
    .eq("reported_by", currentUser.id)
    .in("review_id", reviewIds);
  if (error) {
    throw new Error(`Could not list own reports: ${error.code}`);
  }
  return data.map((report) => report.review_id);
}

export async function listPendingReportedReviews(): Promise<ReportedReview[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, reason, created_at, reporter:profiles!reports_reported_by_fkey(display_name), review:reviews(id, rating, body, created_at, author:profiles!reviews_user_id_fkey(display_name), place:places(name, slug))",
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) {
    throw new Error(`Could not list pending reports: ${error.code}`);
  }

  return groupReportsByReview(
    data.map((report) => ({
      id: report.id,
      reason: report.reason,
      createdAt: report.created_at,
      reporterName: report.reporter.display_name,
      review: {
        id: report.review.id,
        rating: report.review.rating,
        body: report.review.body,
        createdAt: report.review.created_at,
        authorName: report.review.author.display_name,
        place: report.review.place,
      },
    })),
  );
}

export async function listHiddenReviews() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, rating, body, created_at, author:profiles!reviews_user_id_fkey(display_name), place:places(name, slug)",
    )
    .eq("is_hidden", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
  if (error) {
    throw new Error(`Could not list hidden reviews: ${error.code}`);
  }

  return data.map((review) => ({
    id: review.id,
    rating: review.rating,
    body: review.body,
    createdAt: review.created_at,
    authorName: review.author.display_name,
    place: review.place,
  }));
}

export type HiddenReview = Awaited<
  ReturnType<typeof listHiddenReviews>
>[number];

export const countOwnUnreadNotifications = cache(async (): Promise<number> => {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("moderator_notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) {
    throw new Error(`Could not count unread notifications: ${error.code}`);
  }
  return count ?? 0;
});
