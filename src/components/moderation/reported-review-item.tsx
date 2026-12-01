import {
  dismissReviewReports,
  hideReportedReview,
} from "@/app/moderacion/actions";
import { DeleteConfirmDialog } from "@/components/forms/delete-confirm-dialog";
import { ModeratedReviewSummary } from "@/components/moderation/moderated-review-summary";
import { Badge } from "@/components/ui/badge";
import { formatReportCount, formatReviewDate } from "@/lib/places/format";
import type { ReportedReview } from "@/lib/reports/group-reports";

export function ReportedReviewItem({
  reportedReview,
}: {
  reportedReview: ReportedReview;
}) {
  const { review, reports } = reportedReview;

  return (
    <article className="grid gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <ModeratedReviewSummary review={review} />
      <div className="grid gap-2 rounded-lg bg-muted/50 p-3">
        <Badge variant="destructive" className="w-fit">
          {formatReportCount(reports.length)}
        </Badge>
        <ul className="grid gap-1.5 text-sm">
          {reports.map((report) => (
            <li key={report.id} className="break-words">
              <span className="font-medium">{report.reason}</span>
              <span className="text-muted-foreground">
                {" "}
                · {report.reporterName} ·{" "}
                <time dateTime={report.createdAt}>
                  {formatReviewDate(report.createdAt)}
                </time>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <DeleteConfirmDialog
          action={hideReportedReview.bind(null, review.id)}
          triggerLabel="Ocultar reseña"
          title="¿Ocultar esta reseña?"
          description="Deja de verse en la página del lugar y de contar en el promedio. Puedes volver a mostrarla desde Ocultas."
          confirmLabel="Ocultar reseña"
          pendingLabel="Ocultando…"
        />
        <DeleteConfirmDialog
          action={dismissReviewReports.bind(null, review.id)}
          triggerLabel="Descartar"
          triggerVariant="outline"
          confirmVariant="default"
          title="¿Descartar las denuncias?"
          description="La reseña sigue visible y sus denuncias se marcan como rechazadas."
          confirmLabel="Descartar denuncias"
          pendingLabel="Descartando…"
        />
      </div>
    </article>
  );
}
