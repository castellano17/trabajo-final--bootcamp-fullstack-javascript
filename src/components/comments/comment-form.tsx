"use client";

import { useRef } from "react";

import { createComment } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { Field } from "@/components/forms/field";
import { FormStatusMessage } from "@/components/forms/form-status-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Textarea } from "@/components/ui/textarea";
import { commentBodyMaxLength } from "@/lib/comments/config";
import type { FormState } from "@/lib/forms/form-state";

export function CommentForm({ reviewId }: { reviewId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, fieldErrors, handleSubmit, isPending } = useFormAction(
    async (previousState: FormState, formData: FormData) => {
      const result = await createComment(reviewId, previousState, formData);
      if (result.status === "success") {
        formRef.current?.reset();
      }
      return result;
    },
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="grid gap-3"
      aria-label="Comentar"
      noValidate
    >
      <Field label="Tu comentario" errors={fieldErrors.body}>
        {(controlProps) => (
          <Textarea
            {...controlProps}
            name="body"
            rows={3}
            maxLength={commentBodyMaxLength}
            placeholder="¿Coincides? ¿Probaste otra cosa?"
            required
          />
        )}
      </Field>
      <FormStatusMessage state={state} />
      <SubmitButton
        isPending={isPending}
        pendingLabel="Publicando…"
        className="justify-self-start"
      >
        Comentar
      </SubmitButton>
    </form>
  );
}
