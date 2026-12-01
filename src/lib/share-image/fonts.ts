import { readFile } from "node:fs/promises";
import path from "node:path";

import type { ImageResponse } from "next/og";

type ShareImageFonts = NonNullable<
  NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]
>;

export const shareImageFontFamilies = {
  heading: "Bricolage Grotesque",
  body: "Geist",
} as const;

const fontsDirectory = path.join(process.cwd(), "src", "assets", "fonts");

function readFont(fileName: string) {
  return readFile(path.join(fontsDirectory, fileName));
}

export async function loadShareImageFonts(): Promise<ShareImageFonts> {
  const [headingBold, bodyRegular, bodySemiBold] = await Promise.all([
    readFont("BricolageGrotesque-Bold.ttf"),
    readFont("Geist-Regular.ttf"),
    readFont("Geist-SemiBold.ttf"),
  ]);

  return [
    {
      name: shareImageFontFamilies.heading,
      data: headingBold,
      weight: 700,
      style: "normal",
    },
    {
      name: shareImageFontFamilies.body,
      data: bodyRegular,
      weight: 400,
      style: "normal",
    },
    {
      name: shareImageFontFamilies.body,
      data: bodySemiBold,
      weight: 600,
      style: "normal",
    },
  ];
}
