import { describe, expect, it } from "vitest";

import { badgeThresholds } from "@/lib/profile/badge-config";
import { earnedBadges, type ProfileReviewStats } from "@/lib/profile/badges";

const noActivity: ProfileReviewStats = {
  reviewCount: 0,
  helpfulCount: 0,
  photoCount: 0,
  categoryCounts: {},
};

function badgeIds(stats: Partial<ProfileReviewStats>) {
  return earnedBadges({ ...noActivity, ...stats }).map((badge) => badge.id);
}

describe("earnedBadges", () => {
  it("gives each badge exactly at its threshold, not one below", () => {
    const borders = [
      ["first-review", { reviewCount: badgeThresholds.firstReview }],
      ["frequent-reviewer", { reviewCount: badgeThresholds.frequentReviewer }],
      ["photographer", { photoCount: badgeThresholds.photographer }],
      [
        "helpful-to-community",
        { helpfulCount: badgeThresholds.helpfulToCommunity },
      ],
      ["explorer", { categoryCounts: { birria: 1, pastor: 1, mariscos: 1 } }],
    ] as const;

    for (const [badgeId, atThreshold] of borders) {
      const belowThreshold = Object.fromEntries(
        Object.entries(atThreshold).map(([key, value]) => [
          key,
          typeof value === "number" ? value - 1 : { birria: 1, pastor: 1 },
        ]),
      );
      expect(badgeIds(atThreshold), badgeId).toContain(badgeId);
      expect(badgeIds(belowThreshold), badgeId).not.toContain(badgeId);
    }
  });

  it("gives one critic badge per category with enough reviews, and none for Otro", () => {
    const badges = earnedBadges({
      ...noActivity,
      reviewCount: 9,
      categoryCounts: { birria: 3, mariscos: 4, pastor: 2, other: 5 },
    });

    expect(
      badges.filter((badge) => badge.id.startsWith("critic-")),
    ).toMatchObject([
      { id: "critic-birria", label: "Crítico de birria" },
      { id: "critic-mariscos", label: "Crítico de mariscos" },
    ]);
  });

  it("lists the badges in their fixed order", () => {
    const allBadges = badgeIds({
      reviewCount: 6,
      helpfulCount: 10,
      photoCount: 5,
      categoryCounts: { pastor: 3, birria: 3 },
    });

    expect(allBadges).toEqual([
      "first-review",
      "frequent-reviewer",
      "critic-pastor",
      "critic-birria",
      "photographer",
      "helpful-to-community",
    ]);
  });

  it("gives no badge to someone without reviews", () => {
    expect(earnedBadges(noActivity)).toEqual([]);
  });
});
