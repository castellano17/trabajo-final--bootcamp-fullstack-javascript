"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser, isModerator } from "@/lib/auth/session";
import type { FormState } from "@/lib/forms/form-state";
import { logger } from "@/lib/logger";
import { moderationPath } from "@/lib/navigation";
import { placePath, reviewPath } from "@/lib/places/paths";
import { countOwnUnreadNotifications } from "@/lib/reports/queries";
import { reviewIdSchema } from "@/lib/reviews/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<
  ReturnType<typeof createSupabaseServerClient>
>;

type ReportResolution = "accepted" | "rejected";

const noDataFoundCode = "P0002";

const forbiddenState: FormState = {
  status: "error",
  message: "No tienes permiso para moderar reseñas.",
};

const noPendingReportsState: FormState = {
  status: "error",
  message: "Esta reseña ya no tiene denuncias pendientes.",
};

const missingReviewState: FormState = {
  status: "error",
  message: "No encontramos esa reseña.",
};

const failedModerationState: FormState = {
  status: "error",
  message: "No pudimos guardar el cambio. Inténtalo de nuevo.",
};

const resolutionEvents: Record<ReportResolution, string> = {
  accepted: "moderation.review_hidden",
  rejected: "moderation.reports_dismissed",
};

const resolutionMessages: Record<ReportResolution, string> = {
  accepted: "Reseña ocultada.",
  rejected: "Denuncias descartadas.",
};

async function signedInModeratorId(): Promise<string | null> {
  const currentUser = await getCurrentUser();
  return isModerator(currentUser) && currentUser ? currentUser.id : null;
}

async function revalidateModeratedReview(
  supabase: SupabaseServerClient,
  reviewId: string,
) {
  revalidatePath(moderationPath);
  revalidatePath("/lugares");
  revalidatePath("/");
  const { data } = await supabase
    .from("reviews")
    .select("place:places(slug)")
    .eq("id", reviewId)
    .maybeSingle();
  if (data) {
    revalidatePath(placePath(data.place.slug));
    revalidatePath(reviewPath(data.place.slug, reviewId));
  }
}

async function resolveReviewReports(
  reviewId: string,
  resolution: ReportResolution,
): Promise<FormState> {
  const userId = await signedInModeratorId();
  if (!userId) {
    return forbiddenState;
  }
  if (!reviewIdSchema.safeParse(reviewId).success) {
    return missingReviewState;
  }

  const supabase = await createSupabaseServerClient();
  const { data: resolvedReports, error } = await supabase.rpc(
    "resolve_review_reports",
    { target_review_id: reviewId, new_status: resolution },
  );
  if (error) {
    logger.warn("moderation.action_failed", {
      userId,
      reviewId,
      resolution,
      reason: error.code,
    });
    return error.code === noDataFoundCode
      ? noPendingReportsState
      : failedModerationState;
  }

  logger.info(resolutionEvents[resolution], {
    userId,
    reviewId,
    resolvedReports,
  });
  await revalidateModeratedReview(supabase, reviewId);
  return { status: "success", message: resolutionMessages[resolution] };
}

export async function hideReportedReview(reviewId: string): Promise<FormState> {
  return resolveReviewReports(reviewId, "accepted");
}

export async function dismissReviewReports(
  reviewId: string,
): Promise<FormState> {
  return resolveReviewReports(reviewId, "rejected");
}

export async function restoreReview(reviewId: string): Promise<FormState> {
  const userId = await signedInModeratorId();
  if (!userId) {
    return forbiddenState;
  }
  if (!reviewIdSchema.safeParse(reviewId).success) {
    return missingReviewState;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("set_review_hidden", {
    target_review_id: reviewId,
    hidden: false,
  });
  if (error) {
    logger.warn("moderation.action_failed", {
      userId,
      reviewId,
      resolution: "restored",
      reason: error.code,
    });
    return error.code === noDataFoundCode
      ? missingReviewState
      : failedModerationState;
  }

  logger.info("moderation.review_restored", { userId, reviewId });
  await revalidateModeratedReview(supabase, reviewId);
  return { status: "success", message: "Reseña visible de nuevo." };
}

export async function countUnreadNotifications(): Promise<number> {
  if (!(await signedInModeratorId())) {
    return 0;
  }
  return countOwnUnreadNotifications();
}

export async function markNotificationsRead(): Promise<void> {
  const userId = await signedInModeratorId();
  if (!userId) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("moderator_notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  if (error) {
    logger.warn("moderation.action_failed", {
      userId,
      resolution: "notifications_read",
      reason: error.code,
    });
    return;
  }
  revalidatePath(moderationPath);
}
