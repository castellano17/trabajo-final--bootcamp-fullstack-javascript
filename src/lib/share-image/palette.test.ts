import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { shareImagePalette } from "@/lib/share-image/palette";

const tokenNames = {
  background: "background",
  card: "card",
  border: "border",
  foreground: "foreground",
  mutedForeground: "muted-foreground",
  primary: "primary",
  primaryForeground: "primary-foreground",
  rating: "rating",
  "chart-1": "chart-1",
  "chart-2": "chart-2",
  "chart-3": "chart-3",
  "chart-4": "chart-4",
  "chart-5": "chart-5",
} satisfies Record<keyof typeof shareImagePalette, string>;

function readLightThemeTokens(): Map<string, string> {
  const stylesheet = readFileSync(
    path.join(process.cwd(), "src", "app", "globals.css"),
    "utf8",
  );
  const rootBlock = stylesheet.match(/^:root \{([\s\S]*?)^\}/m)?.[1] ?? "";
  const tokens = new Map<string, string>();
  for (const [, name, value] of rootBlock.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    tokens.set(name, value.trim());
  }
  return tokens;
}

function toGammaEncodedByte(linearChannel: number): number {
  const encoded =
    linearChannel <= 0.0031308
      ? 12.92 * linearChannel
      : 1.055 * linearChannel ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(Math.max(encoded, 0), 1) * 255);
}

function oklchToHex(oklch: string): string {
  const [lightness, chroma, hueInDegrees] = (
    oklch.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/)?.slice(1) ?? []
  ).map(Number);
  const hue = (hueInDegrees * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const red =
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short;
  const green =
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short;
  const blue =
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short;
  return `#${[red, green, blue]
    .map((channel) => toGammaEncodedByte(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

describe("shareImagePalette", () => {
  it("matches the light theme tokens in globals.css, so a changed token fails until the hex copy is updated", () => {
    const tokens = readLightThemeTokens();

    for (const [paletteKey, tokenName] of Object.entries(tokenNames)) {
      const tokenValue = tokens.get(tokenName);
      expect(tokenValue, `--${tokenName}`).toMatch(/^oklch\(/);
      expect(
        shareImagePalette[paletteKey as keyof typeof shareImagePalette],
        `--${tokenName}`,
      ).toBe(oklchToHex(tokenValue ?? ""));
    }
  });
});
