type ReportedReviewSummary = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  authorName: string;
  place: { name: string; slug: string };
};

export type PendingReport = {
  id: string;
  reason: string;
  createdAt: string;
  reporterName: string;
  review: ReportedReviewSummary;
};

export type ReportedReview = {
  review: ReportedReviewSummary;
  reports: Omit<PendingReport, "review">[];
};

function firstReportTime(reportedReview: ReportedReview): number {
  return Math.min(
    ...reportedReview.reports.map((report) =>
      new Date(report.createdAt).getTime(),
    ),
  );
}

function compareReportedReviews(
  first: ReportedReview,
  second: ReportedReview,
): number {
  return (
    second.reports.length - first.reports.length ||
    firstReportTime(first) - firstReportTime(second)
  );
}

export function groupReportsByReview(
  pendingReports: PendingReport[],
): ReportedReview[] {
  const reportedReviews = new Map<string, ReportedReview>();
  for (const { review, ...report } of pendingReports) {
    const reportedReview = reportedReviews.get(review.id) ?? {
      review,
      reports: [],
    };
    reportedReview.reports.push(report);
    reportedReviews.set(review.id, reportedReview);
  }
  return [...reportedReviews.values()].sort(compareReportedReviews);
}
