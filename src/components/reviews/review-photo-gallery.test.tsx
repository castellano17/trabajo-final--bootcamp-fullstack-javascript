import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { ReviewPhotoGallery } from "@/components/reviews/review-photo-gallery";

const threePhotos = [
  { id: "photo-1", url: "https://example.com/1.webp" },
  { id: "photo-2", url: "https://example.com/2.webp" },
  { id: "photo-3", url: "https://example.com/3.webp" },
];

class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

describe("ReviewPhotoGallery", () => {
  beforeAll(() => {
    vi.stubGlobal("IntersectionObserver", ObserverStub);
    vi.stubGlobal("ResizeObserver", ObserverStub);
  });

  it("opening the second of three photos says 'Foto 2 de 3' and marks its thumbnail", () => {
    render(
      <ReviewPhotoGallery
        photos={threePhotos}
        authorName="Usuaria Demo"
        startIndex={1}
      />,
    );

    expect(screen.getByText("Foto 2 de 3")).toBeDefined();
    expect(
      screen
        .getByRole("button", { name: "Ver foto 2" })
        .getAttribute("aria-current"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Ver foto 1" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("a review with a single photo shows it without arrows, counter or thumbnails", () => {
    render(
      <ReviewPhotoGallery
        photos={threePhotos.slice(0, 1)}
        authorName="Usuaria Demo"
        startIndex={0}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Foto 1 de la reseña de Usuaria Demo" }),
    ).toBeDefined();
    expect(screen.queryByRole("button", { name: "Foto anterior" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Foto siguiente" })).toBeNull();
    expect(screen.queryByText("Foto 1 de 1")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver foto 1" })).toBeNull();
  });
});
