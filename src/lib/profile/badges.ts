import {
  placeCategories,
  placeCategoryLabels,
  type PlaceCategory,
} from "@/lib/places/categories";
import { badgeThresholds } from "@/lib/profile/badge-config";

export type ProfileReviewStats = {
  reviewCount: number;
  helpfulCount: number;
  photoCount: number;
  categoryCounts: Partial<Record<PlaceCategory, number>>;
};

export type Badge = { id: string; label: string; description: string };

const categoryWithoutCritic: PlaceCategory = "other";

function criticBadges(stats: ProfileReviewStats): Badge[] {
  return placeCategories
    .filter(
      (category) =>
        category !== categoryWithoutCritic &&
        (stats.categoryCounts[category] ?? 0) >= badgeThresholds.categoryCritic,
    )
    .map((category) => {
      const categoryName = placeCategoryLabels[category].toLowerCase();
      return {
        id: `critic-${category}`,
        label: `Crítico de ${categoryName}`,
        description: `${badgeThresholds.categoryCritic} o más reseñas de ${categoryName}`,
      };
    });
}

function reviewedCategoryCount(stats: ProfileReviewStats): number {
  return Object.values(stats.categoryCounts).filter((count) => count > 0)
    .length;
}

export function earnedBadges(stats: ProfileReviewStats): Badge[] {
  const badges: (Badge | false)[] = [
    stats.reviewCount >= badgeThresholds.firstReview && {
      id: "first-review",
      label: "Primera reseña",
      description: "Publicó su primera reseña",
    },
    stats.reviewCount >= badgeThresholds.frequentReviewer && {
      id: "frequent-reviewer",
      label: "Reseñador frecuente",
      description: `${badgeThresholds.frequentReviewer} o más reseñas`,
    },
    ...criticBadges(stats),
    reviewedCategoryCount(stats) >= badgeThresholds.explorerCategories && {
      id: "explorer",
      label: "Explorador",
      description: `Reseñas en ${badgeThresholds.explorerCategories} o más categorías`,
    },
    stats.photoCount >= badgeThresholds.photographer && {
      id: "photographer",
      label: "Fotógrafo",
      description: `${badgeThresholds.photographer} o más fotos`,
    },
    stats.helpfulCount >= badgeThresholds.helpfulToCommunity && {
      id: "helpful-to-community",
      label: "Útil para la comunidad",
      description: `${badgeThresholds.helpfulToCommunity} o más votos "útil"`,
    },
  ];
  return badges.filter((badge): badge is Badge => badge !== false);
}
