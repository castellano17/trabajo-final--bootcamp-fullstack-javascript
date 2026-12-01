import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";

const userEmail = "user@resenit.test";
const adminEmail = "admin@resenit.test";
const userName = "Usuaria Demo";
const adminName = "Admin Demo";
const userProfilePath = "/usuarios/a0000000-0000-0000-0000-000000000001";
const adminProfilePath = "/usuarios/a0000000-0000-0000-0000-000000000003";
const tacosElGueroPath = "/lugares/tacos-el-guero";
const hiddenReviewBody = "Las carnitas estaban secas esta vez.";
const adminComment = "Zz comentario del admin para el perfil.";

async function openFirstReviewDetail(page: Page) {
  await page.goto(tacosElGueroPath);
  const reviewDetailPath = await page
    .locator(`a[href^="${tacosElGueroPath}/resenas/"]`)
    .first()
    .getAttribute("href");
  await page.goto(reviewDetailPath ?? "");
}

test.describe("public profile", () => {
  test("the author name on a review card leads to their profile", async ({
    page,
  }) => {
    await page.goto(tacosElGueroPath);

    await page
      .getByRole("main")
      .getByRole("link", { name: userName })
      .first()
      .click();

    await expect(page).toHaveURL(userProfilePath);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(userName);
  });

  test("the review detail heading and a comment author lead to their profile", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, tacosElGueroPath);
    await openFirstReviewDetail(page);
    await expect(
      page.getByRole("heading", { level: 1 }).getByRole("link"),
    ).toHaveAttribute("href", /^\/usuarios\/[0-9a-f-]{36}$/);

    await page
      .getByRole("form", { name: "Comentar" })
      .getByLabel("Tu comentario")
      .fill(adminComment);
    await page
      .getByRole("form", { name: "Comentar" })
      .getByRole("button", { name: "Comentar" })
      .click();
    const comment = page
      .getByRole("region", { name: "Comentarios" })
      .getByRole("listitem")
      .filter({ hasText: adminComment });
    await expect(comment).toBeVisible();
    await expect(
      comment.getByRole("link", { name: adminName }),
    ).toHaveAttribute("href", adminProfilePath);

    await comment.getByRole("button", { name: "Borrar tu comentario" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Borrar comentario" })
      .click();
    await expect(comment).toHaveCount(0);
  });

  test("the profile shows the figures, the badges and the reviews with their place linked", async ({
    page,
  }) => {
    await page.goto(userProfilePath);

    await expect(page.getByText(/^Miembro desde /)).toBeVisible();
    await expect(
      page.getByText("Reseñas", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Insignias" }),
    ).toBeVisible();
    await expect(
      page.getByText("Primera reseña", { exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Reseñas" })
        .getByRole("link", { name: "Tacos El Güero" }),
    ).toHaveAttribute("href", tacosElGueroPath);
  });

  test("a hidden review does not show in the profile of its author, for a visitor or for the author", async ({
    page,
  }) => {
    await page.goto(userProfilePath);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(userName);
    await expect(page.getByText(hiddenReviewBody)).toHaveCount(0);

    await signInAs(page, userEmail, userProfilePath);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(userName);
    await expect(page.getByText(hiddenReviewBody)).toHaveCount(0);
  });

  test("Reseñadores destacados on the home page leads to a profile", async ({
    page,
  }) => {
    await page.goto("/");

    const section = page.getByRole("region", {
      name: "Reseñadores destacados",
    });
    await section.getByRole("link").first().click();

    await expect(page).toHaveURL(/\/usuarios\/[0-9a-f-]{36}$/);
  });

  test("Ver mi perfil público leads from the private profile to the own public page", async ({
    page,
  }) => {
    await signInAs(page, userEmail, "/perfil");

    await page.getByRole("link", { name: "Ver mi perfil público" }).click();

    await expect(page).toHaveURL(userProfilePath);
  });

  test("a profile that does not exist answers 404", async ({ page }) => {
    const response = await page.goto(
      "/usuarios/00000000-0000-0000-0000-000000000000",
    );

    expect(response?.status()).toBe(404);
  });
});
