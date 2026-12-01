import { searchExcerptMaxLength } from "@/lib/places/config";

const ellipsis = "…";

export function searchExcerpt(reviewBody: string): string {
  const text = reviewBody.trim();
  if (text.length <= searchExcerptMaxLength) {
    return text;
  }
  const cut = text.slice(0, searchExcerptMaxLength - ellipsis.length);
  const lastSpace = cut.lastIndexOf(" ");
  const wordBoundary = lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
  return `${wordBoundary.replace(/[\s,.;:]+$/, "")}${ellipsis}`;
}
