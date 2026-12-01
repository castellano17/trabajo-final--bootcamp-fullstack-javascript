import { placeCategoryLabels } from "@/lib/places/categories";
import { categoryAppearance } from "@/lib/places/category-appearance";
import { filledStarCount } from "@/lib/places/format";
import type { PlaceDetail } from "@/lib/places/queries";
import { shareImageFontFamilies } from "@/lib/share-image/fonts";
import {
  categoryShareIcons,
  ShareImageIcon,
  starShareIcon,
} from "@/lib/share-image/icons";
import { shareImagePalette } from "@/lib/share-image/palette";
import { placeRatingSummary } from "@/lib/share-image/place-rating-summary";
import { ShareImageBrand, ShareImageFrame } from "@/lib/share-image/share-card";

const starPositions = [1, 2, 3, 4, 5];
const categoryTileOpacityHex = "26";
const emptyStarOpacityHex = "66";

type PlaceShareCardProps = {
  place: Pick<
    PlaceDetail,
    "name" | "category" | "address" | "average_rating" | "review_count"
  >;
};

export function PlaceShareCard({ place }: PlaceShareCardProps) {
  const categoryColor =
    shareImagePalette[categoryAppearance[place.category].chartToken];
  const filledStars = filledStarCount(place.average_rating);

  return (
    <ShareImageFrame>
      <ShareImageBrand />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          gap: 20,
          padding: 36,
          borderRadius: 32,
          border: `2px solid ${shareImagePalette.border}`,
          backgroundColor: shareImagePalette.card,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 76,
              height: 76,
              borderRadius: 22,
              backgroundColor: `${categoryColor}${categoryTileOpacityHex}`,
            }}
          >
            <ShareImageIcon
              node={categoryShareIcons[place.category]}
              sizeInPixels={42}
              color={categoryColor}
            />
          </div>
          <span style={{ fontSize: 34, fontWeight: 600, color: categoryColor }}>
            {placeCategoryLabels[place.category]}
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span
            style={{
              display: "block",
              lineClamp: 2,
              fontFamily: shareImageFontFamilies.heading,
              fontWeight: 700,
              fontSize: 60,
              lineHeight: 1.1,
            }}
          >
            {place.name}
          </span>
          <span
            style={{
              display: "block",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              fontSize: 32,
              color: shareImagePalette.mutedForeground,
            }}
          >
            {place.address}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {starPositions.map((position) => {
              const isFilled = position <= filledStars;
              return (
                <ShareImageIcon
                  key={position}
                  node={starShareIcon}
                  sizeInPixels={42}
                  color={
                    isFilled
                      ? shareImagePalette.rating
                      : `${shareImagePalette.mutedForeground}${emptyStarOpacityHex}`
                  }
                  fill={isFilled ? shareImagePalette.rating : "none"}
                />
              );
            })}
          </div>
          <span style={{ fontSize: 36, fontWeight: 600 }}>
            {placeRatingSummary(place)}
          </span>
        </div>
      </div>
    </ShareImageFrame>
  );
}
