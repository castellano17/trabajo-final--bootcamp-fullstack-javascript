"use server";

import { revalidatePath } from "next/cache";

import { commentFormSchema, commentIdSchema } from "@/lib/comments/schemas";
import {
  type FormState,
  readFormField,
  validationErrorState,
} from "@/lib/forms/form-state";
import { logger } from "@/lib/logger";
import { placePath, reviewPath } from "@/lib/places/paths";
import { reportReasonText } from "@/lib/reports/reasons";
import { reportFormSchema } from "@/lib/reports/schemas";
import { failedVoteMessage } from "@/lib/reviews/messages";
import { reviewIdSchema } from "@/lib/reviews/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<
  ReturnType<typeof createSupabaseServerClient>
>;

const uniqueViolationCode = "23505";
const notifyModeratorsFunction = "notify-moderators";
const rowLevelSecurityViolationCode = "42501";
const foreignKeyViolationCode = "23503";

const savedState: FormState = { status: "success", message: "" };

const signedOutVoteState: FormState = {
  status: "error",
  message: "Inicia sesión para marcar reseñas como útiles.",
};

const unavailableVoteState: FormState = {
  status: "error",
  message: "Esta reseña ya no acepta votos.",
};

const failedVoteState: FormState = {
  status: "error",
  message: failedVoteMessage,
};

const signedOutCommentState: FormState = {
  status: "error",
  message: "Inicia sesión para comentar.",
};

const unavailableCommentState: FormState = {
  status: "error",
  message: "Esta reseña ya no acepta comentarios.",
};

const missingCommentState: FormState = {
  status: "error",
  message: "No encontramos ese comentario. Recarga la página.",
};

const signedOutReportState: FormState = {
  status: "error",
  message: "Inicia sesión para denunciar.",
};

const duplicateReportState: FormState = {
  status: "error",
  message: "Ya denunciaste esta reseña.",
};

const unavailableReportState: FormState = {
  status: "error",
  message: "Esta reseña ya no se puede denunciar.",
};

const failedReportState: FormState = {
  status: "error",
  message: "No pudimos enviar tu denuncia. Inténtalo de nuevo.",
};

const failedCommentState: FormState = {
  status: "error",
  message: "No pudimos guardar tu comentario. Inténtalo de nuevo.",
};

async function getSignedInUserId(supabase: SupabaseServerClient) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

function isUnavailableReviewError(errorCode: string): boolean {
  return (
    errorCode === rowLevelSecurityViolationCode ||
    errorCode === foreignKeyViolationCode
  );
}

async function revalidateReviewPages(
  supabase: SupabaseServerClient,
  reviewId: string,
) {
  const { data } = await supabase
    .from("reviews")
    .select("place:places(slug)")
    .eq("id", reviewId)
    .maybeSingle();
  if (!data) {
    return;
  }
  revalidatePath(placePath(data.place.slug));
  revalidatePath(reviewPath(data.place.slug, reviewId));
}

function saveVote(
  supabase: SupabaseServerClient,
  reviewId: string,
  userId: string,
  hasVoted: boolean,
) {
  if (hasVoted) {
    return supabase
      .from("review_votes")
      .delete()
      .eq("review_id", reviewId)
      .eq("user_id", userId);
  }
  return supabase
    .from("review_votes")
    .insert({ review_id: reviewId, user_id: userId });
}

export async function toggleHelpfulVote(
  reviewId: string,
  hasVoted: boolean,
): Promise<FormState> {
  if (!reviewIdSchema.safeParse(reviewId).success) {
    return unavailableVoteState;
  }

  const supabase = await createSupabaseServerClient();
  const userId = await getSignedInUserId(supabase);
  if (!userId) {
    return signedOutVoteState;
  }

  const { error } = await saveVote(supabase, reviewId, userId, hasVoted);
  if (error && error.code !== uniqueViolationCode) {
    logger.warn("review.vote_failed", { userId, reviewId, reason: error.code });
    return isUnavailableReviewError(error.code)
      ? unavailableVoteState
      : failedVoteState;
  }

  await revalidateReviewPages(supabase, reviewId);
  return savedState;
}

function parseCommentForm(formData: FormData) {
  return commentFormSchema.safeParse({ body: readFormField(formData, "body") });
}

export async function createComment(
  reviewId: string,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!reviewIdSchema.safeParse(reviewId).success) {
    return unavailableCommentState;
  }

  const supabase = await createSupabaseServerClient();
  const userId = await getSignedInUserId(supabase);
  if (!userId) {
    return signedOutCommentState;
  }

  const parsed = parseCommentForm(formData);
  if (!parsed.success) {
    return validationErrorState(parsed.error);
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({ review_id: reviewId, user_id: userId, body: parsed.data.body })
    .select("id")
    .single();
  if (error) {
    logger.warn("comment.save_failed", {
      userId,
      reviewId,
      reason: error.code,
    });
    return isUnavailableReviewError(error.code)
      ? unavailableCommentState
      : failedCommentState;
  }

  logger.info("comment.created", { userId, reviewId, commentId: data.id });
  await revalidateReviewPages(supabase, reviewId);
  return { status: "success", message: "Comentario publicado." };
}

export async function updateComment(
  commentId: string,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!commentIdSchema.safeParse(commentId).success) {
    return missingCommentState;
  }

  const supabase = await createSupabaseServerClient();
  const userId = await getSignedInUserId(supabase);
  if (!userId) {
    return signedOutCommentState;
  }

  const parsed = parseCommentForm(formData);
  if (!parsed.success) {
    return validationErrorState(parsed.error);
  }

  const { data, error } = await supabase
    .from("comments")
    .update({ body: parsed.data.body })
    .eq("id", commentId)
    .select("review_id")
    .maybeSingle();
  if (error) {
    logger.warn("comment.save_failed", {
      userId,
      commentId,
      reason: error.code,
    });
    return failedCommentState;
  }
  if (!data) {
    return missingCommentState;
  }

  logger.info("comment.updated", { userId, commentId });
  await revalidateReviewPages(supabase, data.review_id);
  return { status: "success", message: "Comentario actualizado." };
}

export async function deleteComment(commentId: string): Promise<FormState> {
  if (!commentIdSchema.safeParse(commentId).success) {
    return missingCommentState;
  }

  const supabase = await createSupabaseServerClient();
  const userId = await getSignedInUserId(supabase);
  if (!userId) {
    return signedOutCommentState;
  }

  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .select("review_id")
    .maybeSingle();
  if (error) {
    logger.warn("comment.save_failed", {
      userId,
      commentId,
      reason: error.code,
    });
    return failedCommentState;
  }
  if (!data) {
    return missingCommentState;
  }

  logger.info("comment.deleted", { userId, commentId });
  await revalidateReviewPages(supabase, data.review_id);
  return { status: "success", message: "Comentario borrado." };
}

function reportStateForError(errorCode: string): FormState {
  if (errorCode === uniqueViolationCode) {
    return duplicateReportState;
  }
  return isUnavailableReviewError(errorCode)
    ? unavailableReportState
    : failedReportState;
}

async function notifyModerators(
  supabase: SupabaseServerClient,
  userId: string,
  reportId: string,
) {
  const { error } = await supabase.functions.invoke(notifyModeratorsFunction, {
    body: { reportId },
  });
  if (error) {
    logger.warn("report.notify_failed", {
      userId,
      reportId,
      reason: error.name,
    });
  }
}

export async function reportReview(
  reviewId: string,
  _previousState: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!reviewIdSchema.safeParse(reviewId).success) {
    return unavailableReportState;
  }

  const supabase = await createSupabaseServerClient();
  const userId = await getSignedInUserId(supabase);
  if (!userId) {
    return signedOutReportState;
  }

  const parsed = reportFormSchema.safeParse({
    reason: readFormField(formData, "reason"),
    details: readFormField(formData, "details"),
  });
  if (!parsed.success) {
    return validationErrorState(parsed.error);
  }

  const { data: report, error } = await supabase
    .from("reports")
    .insert({
      review_id: reviewId,
      reported_by: userId,
      reason: reportReasonText(parsed.data),
    })
    .select("id")
    .single();
  if (error) {
    logger.warn("report.save_failed", { userId, reviewId, reason: error.code });
    return reportStateForError(error.code);
  }

  logger.info("report.created", { userId, reviewId, reportId: report.id });
  await notifyModerators(supabase, userId, report.id);
  await revalidateReviewPages(supabase, reviewId);
  return {
    status: "success",
    message: "Gracias, un moderador la va a revisar.",
  };
}
