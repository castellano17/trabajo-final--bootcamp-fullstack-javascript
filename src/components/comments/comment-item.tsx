"use client";

import Link from "next/link";
import { useState } from "react";

import { updateComment } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { DeleteCommentDialog } from "@/components/comments/delete-comment-dialog";
import { Field } from "@/components/forms/field";
import { FormStatusMessage } from "@/components/forms/form-status-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { commentBodyMaxLength } from "@/lib/comments/config";
import type { ReviewComment } from "@/lib/comments/queries";
import type { FormState } from "@/lib/forms/form-state";
import { formatReviewDate } from "@/lib/places/format";
import { publicProfilePath } from "@/lib/profile/paths";

type CommentItemProps = {
  comment: ReviewComment;
  canManage: boolean;
};

type CommentEditFormProps = {
  comment: ReviewComment;
  onClose: () => void;
};

function CommentEditForm({ comment, onClose }: CommentEditFormProps) {
  const { state, fieldErrors, handleSubmit, isPending } = useFormAction(
    async (previousState: FormState, formData: FormData) => {
      const result = await updateComment(comment.id, previousState, formData);
      if (result.status === "success") {
        onClose();
      }
      return result;
    },
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-2 pt-1"
      aria-label="Editar comentario"
      noValidate
    >
      <Field label="Tu comentario" errors={fieldErrors.body}>
        {(controlProps) => (
          <Textarea
            {...controlProps}
            name="body"
            rows={3}
            maxLength={commentBodyMaxLength}
            defaultValue={comment.body}
            required
          />
        )}
      </Field>
      <FormStatusMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton size="sm" isPending={isPending} pendingLabel="Guardando…">
          Guardar
        </SubmitButton>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function CommentItem({ comment, canManage }: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const canEdit = canManage && comment.isOwn;

  return (
    <article className="flex gap-3">
      <Link
        href={publicProfilePath(comment.author.userId)}
        tabIndex={-1}
        aria-hidden="true"
        className="rounded-full"
      >
        <UserAvatar
          displayName={comment.author.displayName}
          avatarUrl={comment.author.avatarUrl}
          size="sm"
        />
      </Link>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link
            href={publicProfilePath(comment.author.userId)}
            className="font-medium underline-offset-4 hover:underline"
          >
            {comment.author.displayName}
          </Link>
          <time
            dateTime={comment.createdAt}
            className="text-xs text-muted-foreground"
          >
            {formatReviewDate(comment.createdAt)}
          </time>
          {comment.isEdited && (
            <span className="text-xs text-muted-foreground">(editado)</span>
          )}
        </p>
        {isEditing ? (
          <CommentEditForm
            comment={comment}
            onClose={() => setIsEditing(false)}
          />
        ) : (
          <p className="text-sm leading-relaxed break-words whitespace-pre-line">
            {comment.body}
          </p>
        )}
        {canEdit && !isEditing && (
          <div className="flex gap-1 pt-1">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              aria-label="Editar tu comentario"
              onClick={() => setIsEditing(true)}
            >
              Editar
            </Button>
            <DeleteCommentDialog commentId={comment.id} />
          </div>
        )}
      </div>
    </article>
  );
}
