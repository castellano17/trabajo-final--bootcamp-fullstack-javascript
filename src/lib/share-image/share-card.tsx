import type { ReactNode } from "react";

import { siteName } from "@/lib/site-metadata";
import { shareImageSize } from "@/lib/share-image/config";
import { shareImageFontFamilies } from "@/lib/share-image/fonts";
import { logoShareIcon, ShareImageIcon } from "@/lib/share-image/icons";
import { shareImagePalette } from "@/lib/share-image/palette";

export function ShareImageFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: shareImageSize.width,
        height: shareImageSize.height,
        display: "flex",
        flexDirection: "column",
        gap: 36,
        padding: 56,
        backgroundColor: shareImagePalette.background,
        color: shareImagePalette.foreground,
        fontFamily: shareImageFontFamilies.body,
      }}
    >
      {children}
    </div>
  );
}

export function ShareImageBrand({ scale = 1 }: { scale?: number }) {
  const logoSizeInPixels = 60 * scale;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 * scale }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: logoSizeInPixels,
          height: logoSizeInPixels,
          borderRadius: 16 * scale,
          backgroundColor: shareImagePalette.primary,
        }}
      >
        <ShareImageIcon
          node={logoShareIcon}
          sizeInPixels={32 * scale}
          color={shareImagePalette.primaryForeground}
        />
      </div>
      <span
        style={{
          fontFamily: shareImageFontFamilies.heading,
          fontWeight: 700,
          fontSize: 42 * scale,
        }}
      >
        {siteName}
      </span>
    </div>
  );
}
