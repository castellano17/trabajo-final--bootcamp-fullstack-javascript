import { describe, expect, it } from "vitest";

import {
  groupReportsByReview,
  type PendingReport,
} from "@/lib/reports/group-reports";

function pendingReport(
  reviewId: string,
  reportId: string,
  createdAt: string,
): PendingReport {
  return {
    id: reportId,
    reason: "Spam o publicidad",
    createdAt,
    reporterName: `Denunciante ${reportId}`,
    review: {
      id: reviewId,
      rating: 1,
      body: `Reseña ${reviewId}`,
      createdAt: "2026-11-01T00:00:00Z",
      authorName: "Autora",
      place: { name: "Tacos", slug: "tacos" },
    },
  };
}

describe("groupReportsByReview", () => {
  it("Pendientes shows one row per review, the review with most reports first and, on a tie, the one reported first", () => {
    const rows = groupReportsByReview([
      pendingReport("tie-newer", "r1", "2026-11-20T10:00:00Z"),
      pendingReport("tie-older", "r2", "2026-11-20T09:00:00Z"),
      pendingReport("most-reported", "r3", "2026-11-21T09:00:00Z"),
      pendingReport("most-reported", "r4", "2026-11-22T09:00:00Z"),
    ]);

    expect(rows.map((row) => row.review.id)).toEqual([
      "most-reported",
      "tie-older",
      "tie-newer",
    ]);
    expect(rows[0]?.reports.map((report) => report.id)).toEqual(["r3", "r4"]);
  });
});
