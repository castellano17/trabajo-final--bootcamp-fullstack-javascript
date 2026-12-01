import { ImageResponse } from "next/og";

import { siteDescription, siteName } from "@/lib/site-metadata";
import {
  shareImageContentType,
  shareImageSize,
} from "@/lib/share-image/config";
import { loadShareImageFonts } from "@/lib/share-image/fonts";
import { shareImagePalette } from "@/lib/share-image/palette";
import { ShareImageBrand, ShareImageFrame } from "@/lib/share-image/share-card";

export const alt = `${siteName}: ${siteDescription}`;
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function SiteShareImage() {
  return new ImageResponse(
    <ShareImageFrame>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          gap: 40,
          paddingLeft: 24,
        }}
      >
        <ShareImageBrand scale={2.2} />
        <span
          style={{
            maxWidth: 900,
            fontSize: 52,
            lineHeight: 1.25,
            color: shareImagePalette.mutedForeground,
          }}
        >
          {siteDescription}
        </span>
      </div>
    </ShareImageFrame>,
    { ...size, fonts: await loadShareImageFonts() },
  );
}
