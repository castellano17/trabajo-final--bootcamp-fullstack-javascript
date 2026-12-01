import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";

import { getPlaceBySlug } from "@/lib/places/queries";
import { placeSlugSchema } from "@/lib/places/schemas";
import {
  shareImageContentType,
  shareImageSize,
} from "@/lib/share-image/config";
import { loadShareImageFonts } from "@/lib/share-image/fonts";
import { PlaceShareCard } from "@/lib/share-image/place-share-card";

export const alt = "Tarjeta de ReseñIt con el lugar y su puntaje";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function PlaceShareImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const place = placeSlugSchema.safeParse(slug).success
    ? await getPlaceBySlug(slug)
    : null;
  if (!place) {
    notFound();
  }

  return new ImageResponse(<PlaceShareCard place={place} />, {
    ...size,
    fonts: await loadShareImageFonts(),
  });
}
