import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopReviewers } from "@/components/home/top-reviewers";

describe("TopReviewers", () => {
  it("shows nothing when nobody has helpful votes", () => {
    const { container } = render(<TopReviewers reviewers={[]} />);

    expect(container.innerHTML).toBe("");
  });

  it("links each featured reviewer to their public profile", () => {
    render(
      <TopReviewers
        reviewers={[
          {
            userId: "a0000000-0000-0000-0000-000000000002",
            displayName: "Diego Ramírez",
            avatarUrl: null,
            reviewCount: 4,
            helpfulCount: 9,
          },
        ]}
      />,
    );

    screen.getByRole("heading", { name: "Reseñadores destacados" });
    expect(
      screen.getByRole("link", { name: /Diego Ramírez/ }).getAttribute("href"),
    ).toBe("/usuarios/a0000000-0000-0000-0000-000000000002");
  });
});
