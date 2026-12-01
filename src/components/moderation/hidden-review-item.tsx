import { restoreReview } from "@/app/moderacion/actions";
import { DeleteConfirmDialog } from "@/components/forms/delete-confirm-dialog";
import { ModeratedReviewSummary } from "@/components/moderation/moderated-review-summary";
import type { HiddenReview } from "@/lib/reports/queries";

export function HiddenReviewItem({ review }: { review: HiddenReview }) {
  return (
    <article className="grid gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <ModeratedReviewSummary review={review} />
      <DeleteConfirmDialog
        action={restoreReview.bind(null, review.id)}
        triggerLabel="Volver a mostrar"
        triggerVariant="outline"
        confirmVariant="default"
        title="¿Volver a mostrar esta reseña?"
        description="Vuelve a la página del lugar y a contar en el promedio."
        confirmLabel="Volver a mostrar"
        pendingLabel="Guardando…"
      />
    </article>
  );
}
