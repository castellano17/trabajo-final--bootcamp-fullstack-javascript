"use client";

import type { ComponentProps } from "react";

import { FormStatusMessage } from "@/components/forms/form-status-message";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  type FormAction,
  useFormAction,
} from "@/components/forms/use-form-action";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type ButtonVariant = ComponentProps<typeof Button>["variant"];

type DeleteConfirmDialogProps = {
  action: FormAction;
  triggerLabel?: string;
  triggerAccessibleLabel?: string;
  triggerSize?: ComponentProps<typeof Button>["size"];
  triggerVariant?: ButtonVariant;
  confirmVariant?: ButtonVariant;
  pendingLabel?: string;
  title: string;
  description: string;
  confirmLabel: string;
};

export function DeleteConfirmDialog({
  action,
  triggerLabel = "Borrar",
  triggerAccessibleLabel,
  triggerSize,
  triggerVariant = "destructive",
  confirmVariant = "destructive",
  pendingLabel = "Borrando…",
  title,
  description,
  confirmLabel,
}: DeleteConfirmDialogProps) {
  const { state, handleSubmit, isPending } = useFormAction(action);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant={triggerVariant}
          size={triggerSize}
          aria-label={triggerAccessibleLabel}
        >
          {triggerLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormStatusMessage state={state} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <form onSubmit={handleSubmit} className="max-sm:w-full">
            <SubmitButton
              variant={confirmVariant}
              className="w-full"
              isPending={isPending}
              pendingLabel={pendingLabel}
            >
              {confirmLabel}
            </SubmitButton>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
