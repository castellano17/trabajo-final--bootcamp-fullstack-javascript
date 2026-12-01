"use client";

import { Flag } from "lucide-react";
import { useId, useState } from "react";

import { reportReview } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { Field } from "@/components/forms/field";
import { FormStatusMessage } from "@/components/forms/form-status-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { FormState } from "@/lib/forms/form-state";
import { reportDetailsMaxLength } from "@/lib/reports/config";
import {
  type ReportReason,
  reportReasonLabels,
  reportReasons,
} from "@/lib/reports/reasons";

type ReportReviewDialogProps = {
  reviewId: string;
  hasReported: boolean;
};

type ReportReasonOptionsProps = {
  selectedReason: ReportReason | null;
  onSelect: (reason: ReportReason) => void;
  errors?: string[];
};

function ReportReasonOptions({
  selectedReason,
  onSelect,
  errors,
}: ReportReasonOptionsProps) {
  const errorId = useId();
  const hasErrors = Boolean(errors?.length);

  return (
    <fieldset
      className="grid gap-2"
      aria-describedby={hasErrors ? errorId : undefined}
    >
      <legend className="mb-2 text-sm leading-none font-medium">Motivo</legend>
      {reportReasons.map((reason) => (
        <label
          key={reason}
          className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name="reason"
            value={reason}
            checked={selectedReason === reason}
            onChange={() => onSelect(reason)}
            className="accent-primary"
          />
          {reportReasonLabels[reason]}
        </label>
      ))}
      {hasErrors && (
        <p id={errorId} className="text-sm text-destructive">
          {errors?.[0]}
        </p>
      )}
    </fieldset>
  );
}

export function ReportReviewDialog({
  reviewId,
  hasReported,
}: ReportReviewDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(
    null,
  );
  const [thanksMessage, setThanksMessage] = useState<string | null>(null);
  const { state, fieldErrors, handleSubmit, isPending } = useFormAction(
    async (previousState: FormState, formData: FormData) => {
      const result = await reportReview(reviewId, previousState, formData);
      if (result.status === "success") {
        setIsOpen(false);
        setThanksMessage(result.message);
      }
      return result;
    },
  );

  if (hasReported) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="ghost" disabled>
          <Flag data-icon="inline-start" aria-hidden="true" />
          Ya la denunciaste
        </Button>
        {thanksMessage && (
          <p role="status" className="text-sm text-muted-foreground">
            {thanksMessage}
          </p>
        )}
      </div>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="ghost">
          <Flag data-icon="inline-start" aria-hidden="true" />
          Denunciar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Denunciar reseña</DialogTitle>
          <DialogDescription>
            Un moderador la va a revisar. Tu nombre solo lo ven los moderadores.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit}
          className="grid gap-4"
          aria-label="Denunciar reseña"
          noValidate
        >
          <ReportReasonOptions
            selectedReason={selectedReason}
            onSelect={setSelectedReason}
            errors={fieldErrors.reason}
          />
          {selectedReason === "other" && (
            <Field label="Cuéntanos el motivo" errors={fieldErrors.details}>
              {(controlProps) => (
                <Textarea
                  {...controlProps}
                  name="details"
                  rows={3}
                  maxLength={reportDetailsMaxLength}
                  required
                />
              )}
            </Field>
          )}
          <FormStatusMessage state={state} />
          <DialogFooter>
            <SubmitButton isPending={isPending} pendingLabel="Enviando…">
              Enviar denuncia
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
