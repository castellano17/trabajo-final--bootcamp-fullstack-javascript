import { render } from "@testing-library/react";
import { Star, Utensils, type LucideIcon } from "lucide-react";
import { describe, expect, it } from "vitest";

import { placeCategories } from "@/lib/places/categories";
import { categoryAppearance } from "@/lib/places/category-appearance";
import {
  categoryShareIcons,
  logoShareIcon,
  starShareIcon,
  type ShareImageIconNode,
} from "@/lib/share-image/icons";

function drawnShapes(Icon: LucideIcon) {
  const { container } = render(<Icon />);
  return Array.from(container.querySelectorAll("svg > *")).map((shape) => ({
    tag: shape.tagName,
    attributes: Object.fromEntries(
      ["d", "cx", "cy", "r"]
        .filter((name) => shape.hasAttribute(name))
        .map((name) => [name, shape.getAttribute(name)]),
    ),
  }));
}

function copiedShapes(node: ShareImageIconNode) {
  return node.map(([tag, attributes]) => ({ tag, attributes }));
}

describe("share image icons", () => {
  it("draws the same icon as the app for every category, the logo and the stars", () => {
    for (const category of placeCategories) {
      expect(copiedShapes(categoryShareIcons[category]), category).toEqual(
        drawnShapes(categoryAppearance[category].icon),
      );
    }
    expect(copiedShapes(logoShareIcon)).toEqual(drawnShapes(Utensils));
    expect(copiedShapes(starShareIcon)).toEqual(drawnShapes(Star));
  });
});
