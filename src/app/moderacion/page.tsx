import type { Metadata } from "next";
import Link from "next/link";

import { HiddenReviewItem } from "@/components/moderation/hidden-review-item";
import { MarkNotificationsRead } from "@/components/moderation/mark-notifications-read";
import { ReportedReviewItem } from "@/components/moderation/reported-review-item";
import { requireModeratorPage } from "@/lib/auth/moderator-page";
import { cn } from "@/lib/utils";
import { hiddenReviewsPath, moderationPath } from "@/lib/navigation";
import {
  listHiddenReviews,
  listPendingReportedReviews,
} from "@/lib/reports/queries";

export const metadata: Metadata = {
  title: "Moderación · ReseñIt",
};

const moderationViews = [
  { href: moderationPath, label: "Pendientes", showsHidden: false },
  { href: hiddenReviewsPath, label: "Ocultas", showsHidden: true },
];

function EmptyModerationList({ message }: { message: string }) {
  return (
    <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-muted-foreground">
      {message}
    </p>
  );
}

async function PendingReports() {
  const reportedReviews = await listPendingReportedReviews();
  if (reportedReviews.length === 0) {
    return <EmptyModerationList message="No hay denuncias pendientes." />;
  }
  return (
    <ul className="grid gap-4">
      {reportedReviews.map((reportedReview) => (
        <li key={reportedReview.review.id}>
          <ReportedReviewItem reportedReview={reportedReview} />
        </li>
      ))}
    </ul>
  );
}

async function HiddenReviews() {
  const hiddenReviews = await listHiddenReviews();
  if (hiddenReviews.length === 0) {
    return <EmptyModerationList message="No hay reseñas ocultas." />;
  }
  return (
    <ul className="grid gap-4">
      {hiddenReviews.map((review) => (
        <li key={review.id}>
          <HiddenReviewItem review={review} />
        </li>
      ))}
    </ul>
  );
}

export default async function ModerationPage({
  searchParams,
}: PageProps<"/moderacion">) {
  await requireModeratorPage(moderationPath);
  const { vista } = await searchParams;
  const showsHidden = vista === "ocultas";

  return (
    <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-6 px-4 py-10">
      <MarkNotificationsRead />
      <h1 className="font-heading text-3xl font-bold">Moderación</h1>
      <nav aria-label="Vistas de moderación">
        <ul className="flex gap-1 rounded-lg bg-muted p-1 text-sm font-medium">
          {moderationViews.map((view) => {
            const isCurrent = view.showsHidden === showsHidden;
            return (
              <li key={view.href} className="flex-1">
                <Link
                  href={view.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-3 py-1.5 text-center transition-colors",
                    isCurrent
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {view.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {showsHidden ? <HiddenReviews /> : <PendingReports />}
    </main>
  );
}
