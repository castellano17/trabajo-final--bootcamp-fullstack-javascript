import { expect, test, type Page } from "@playwright/test";

import { seedPassword, signInAs, submitSignIn } from "./support/auth";
import { readCspViolations, trackCspViolations } from "./support/csp";
import { uniquePlaceName } from "./support/places";
import { chooseRating } from "./support/reviews";

const userEmail = "user@resenit.test";
const moderatorEmail = "moderator@resenit.test";
const adminEmail = "admin@resenit.test";
const userReviewBody = "Zz reseña de la usuaria para comentar.";
const moderatorReviewBody = "Zz reseña del moderador para comentar.";
const hiddenReviewPath =
  "/lugares/carnitas-michoacan/resenas/c0000000-0000-0000-0000-000000000001";
const hiddenReviewUuidPath =
  "/lugares/b0000000-0000-0000-0000-000000000004/resenas/c0000000-0000-0000-0000-000000000001";
const notFoundHeading = "No encontramos esta página";

const placeName = uniquePlaceName();
let placePath = "";
let userReviewPath = "";
let moderatorReviewPath = "";

function reviewCard(page: Page, reviewBody: string) {
  return page.getByRole("article").filter({ hasText: reviewBody });
}

function helpfulButton(page: Page, reviewBody: string) {
  return reviewCard(page, reviewBody).getByRole("button", { name: /^Útil/ });
}

function commentForm(page: Page) {
  return page.getByRole("form", { name: "Comentar" });
}

function commentInList(page: Page, commentBody: string) {
  return page
    .getByRole("region", { name: "Comentarios" })
    .getByRole("listitem")
    .filter({ hasText: commentBody });
}

function serverActionResponse(page: Page) {
  return page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
}

async function writeReview(
  page: Page,
  { email, body, stars }: { email: string; body: string; stars: string },
) {
  await signInAs(page, email, `${placePath}/resena`);
  await chooseRating(page, stars);
  await page.getByLabel("Tu reseña").fill(body);
  await page.getByRole("button", { name: "Publicar reseña" }).click();
  await expect(page).toHaveURL(placePath);
}

async function reviewDetailPath(page: Page, reviewBody: string) {
  const dateLink = reviewCard(page, reviewBody)
    .getByRole("link")
    .filter({ has: page.locator("time") });
  return (await dateLink.getAttribute("href")) ?? "";
}

async function postComment(page: Page, commentBody: string) {
  await commentForm(page).getByLabel("Tu comentario").fill(commentBody);
  await commentForm(page).getByRole("button", { name: "Comentar" }).click();
  await expect(commentInList(page, commentBody)).toBeVisible();
}

test.describe("comments and helpful votes", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(placeName);
    await adminPage.getByLabel("Categoría").selectOption("guisado");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 10");
    await adminPage.getByRole("button", { name: "Crear lugar" }).click();
    await expect(adminPage).toHaveURL(/\/lugares\/zz-prueba-[a-z0-9-]+$/);
    placePath = new URL(adminPage.url()).pathname;
    await adminPage.close();

    const userPage = await browser.newPage();
    await writeReview(userPage, {
      email: userEmail,
      body: userReviewBody,
      stars: "1 estrella",
    });
    userReviewPath = await reviewDetailPath(userPage, userReviewBody);
    await userPage.close();

    const moderatorPage = await browser.newPage();
    await writeReview(moderatorPage, {
      email: moderatorEmail,
      body: moderatorReviewBody,
      stars: "2 estrellas",
    });
    moderatorReviewPath = await reviewDetailPath(
      moderatorPage,
      moderatorReviewBody,
    );
    await moderatorPage.close();
  });

  test.afterAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, placePath);
    await adminPage
      .getByRole("button", { name: "Borrar", exact: true })
      .click();
    await adminPage
      .getByRole("alertdialog")
      .getByRole("button", { name: "Borrar lugar" })
      .click();
    await expect(adminPage).toHaveURL("/lugares");
    await adminPage.close();
  });

  test("when two users vote the same review at the same time, the counter goes up by 2", async ({
    browser,
  }) => {
    const voterPages = await Promise.all([
      browser.newPage(),
      browser.newPage(),
    ]);
    await signInAs(voterPages[0], moderatorEmail, placePath);
    await signInAs(voterPages[1], adminEmail, placePath);

    await Promise.all(
      voterPages.map((voterPage) =>
        Promise.all([
          serverActionResponse(voterPage),
          helpfulButton(voterPage, userReviewBody).click(),
        ]),
      ),
    );

    for (const voterPage of voterPages) {
      await voterPage.reload();
      await expect(helpfulButton(voterPage, userReviewBody)).toHaveText(
        "Útil (2)",
      );
      await expect(helpfulButton(voterPage, userReviewBody)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await voterPage.close();
    }
  });

  test("a hidden review is not found for a visitor, and its author and the moderator see it with the notice", async ({
    page,
    browser,
  }) => {
    const visitorResponse = await page.goto(hiddenReviewPath);
    expect(visitorResponse?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: notFoundHeading }),
    ).toBeVisible();

    await signInAs(page, userEmail, hiddenReviewPath);
    await expect(
      page.getByText("Un moderador ocultó tu reseña."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Útil/ })).toHaveCount(0);
    await expect(commentForm(page)).toHaveCount(0);

    const moderatorPage = await browser.newPage();
    await signInAs(moderatorPage, moderatorEmail, hiddenReviewPath);
    await expect(
      moderatorPage.getByText("Esta reseña está oculta por moderación."),
    ).toBeVisible();
    await expect(commentForm(moderatorPage)).toHaveCount(0);
    await moderatorPage.close();
  });

  test("a user marks another person's review as helpful, it survives a reload, and tapping again removes it; their own review shows the counter without the button", async ({
    page,
  }) => {
    await signInAs(page, userEmail, placePath);
    await expect(helpfulButton(page, userReviewBody)).toHaveCount(0);
    await expect(reviewCard(page, userReviewBody)).toContainText(
      "2 personas la marcaron como útil",
    );

    const voteButton = helpfulButton(page, moderatorReviewBody);
    await expect(voteButton).toHaveText("Útil (0)");
    await Promise.all([serverActionResponse(page), voteButton.click()]);
    await expect(voteButton).toHaveText("Útil (1)");
    await page.reload();
    await expect(voteButton).toHaveText("Útil (1)");
    await expect(voteButton).toHaveAttribute("aria-pressed", "true");

    await Promise.all([serverActionResponse(page), voteButton.click()]);
    await expect(voteButton).toHaveText("Útil (0)");
    await page.reload();
    await expect(voteButton).toHaveText("Útil (0)");
    await expect(voteButton).toHaveAttribute("aria-pressed", "false");
  });

  test("a visitor who taps Útil signs in and comes back to the same page", async ({
    page,
  }) => {
    await page.goto(placePath);
    await reviewCard(page, moderatorReviewBody)
      .getByRole("link", { name: /^Útil/ })
      .click();
    await expect(page).toHaveURL(
      `/iniciar-sesion?next=${encodeURIComponent(placePath)}`,
    );

    await submitSignIn(page, {
      email: adminEmail,
      password: seedPassword,
      path: page.url(),
    });
    await expect(page).toHaveURL(placePath);
    await expect(helpfulButton(page, moderatorReviewBody)).toBeVisible();
  });

  test("a visitor opening the detail sees Inicia sesión para comentar, which signs them in and brings them back", async ({
    page,
  }) => {
    await page.goto(userReviewPath);
    await expect(commentForm(page)).toHaveCount(0);
    await page
      .getByRole("link", { name: "Inicia sesión para comentar" })
      .click();
    await expect(page).toHaveURL(
      `/iniciar-sesion?next=${encodeURIComponent(userReviewPath)}`,
    );

    await submitSignIn(page, {
      email: moderatorEmail,
      password: seedPassword,
      path: page.url(),
    });
    await expect(page).toHaveURL(userReviewPath);
    await expect(commentForm(page)).toBeVisible();
  });

  test("Comentar on the card opens the detail form, and a new comment shows in the list and in the place preview", async ({
    page,
  }) => {
    await signInAs(page, moderatorEmail, placePath);
    await reviewCard(page, userReviewBody)
      .getByRole("link", { name: "Comentar" })
      .click();
    await expect(page).toHaveURL(`${userReviewPath}#comentar`);

    await postComment(page, "Zz comentario del moderador.");
    await expect(commentForm(page).getByLabel("Tu comentario")).toHaveValue("");

    await page.goto(placePath);
    await expect(reviewCard(page, userReviewBody)).toContainText(
      "Zz comentario del moderador.",
    );
  });

  test("each card on the place page shows its 2 latest comments and Ver los N comentarios once there are 3 or more", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, userReviewPath);
    for (const commentBody of [
      "Zz primer comentario del admin.",
      "Zz segundo comentario del admin.",
      "Zz tercer comentario del admin.",
    ]) {
      await postComment(page, commentBody);
    }
    await page.goto(moderatorReviewPath);
    await postComment(page, "Zz comentario en la otra reseña.");

    await page.goto(placePath);
    const userCard = reviewCard(page, userReviewBody);
    await expect(userCard).toContainText("Zz segundo comentario del admin.");
    await expect(userCard).toContainText("Zz tercer comentario del admin.");
    await expect(userCard).not.toContainText("Zz primer comentario del admin.");
    await expect(userCard).not.toContainText("Zz comentario del moderador.");
    await expect(
      userCard.getByRole("link", { name: "Ver los 4 comentarios" }),
    ).toBeVisible();
    await expect(reviewCard(page, moderatorReviewBody)).toContainText(
      "Zz comentario en la otra reseña.",
    );
  });

  test("the comment form rejects an empty, blank or longer than 1000 characters comment", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, moderatorReviewPath);
    const commentField = commentForm(page).getByLabel("Tu comentario");
    const submitButton = commentForm(page).getByRole("button", {
      name: "Comentar",
    });

    await submitButton.click();
    await expect(commentForm(page)).toContainText("Escribe tu comentario.");

    await commentField.fill("   ");
    await submitButton.click();
    await expect(commentForm(page)).toContainText("Escribe tu comentario.");

    await commentField.evaluate((field) => field.removeAttribute("maxlength"));
    await commentField.fill("a".repeat(1001));
    await submitButton.click();
    await expect(commentForm(page)).toContainText(
      "El comentario no puede superar los 1000 caracteres.",
    );

    await page.reload();
    await expect(
      page.getByRole("region", { name: "Comentarios" }).getByRole("listitem"),
    ).toHaveCount(1);
  });

  test("the author edits a comment in place and it shows (editado); others do not see Editar or Borrar", async ({
    page,
    browser,
  }) => {
    await signInAs(page, moderatorEmail, userReviewPath);
    const ownComment = commentInList(page, "Zz comentario del moderador.");
    await ownComment
      .getByRole("button", { name: "Editar tu comentario" })
      .click();
    await ownComment
      .getByLabel("Tu comentario")
      .fill("Zz comentario del moderador, corregido.");
    await ownComment.getByRole("button", { name: "Guardar" }).click();
    await expect(
      commentInList(page, "Zz comentario del moderador, corregido."),
    ).toContainText("(editado)");

    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, userReviewPath);
    const othersComment = commentInList(
      adminPage,
      "Zz comentario del moderador, corregido.",
    );
    await expect(othersComment.getByRole("button")).toHaveCount(0);
    await expect(
      commentInList(adminPage, "Zz primer comentario del admin.").getByRole(
        "button",
        { name: "Editar tu comentario" },
      ),
    ).toBeVisible();
    await adminPage.close();
  });

  test("the author deletes a comment after confirming, and Ver los N comentarios goes down by 1", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, userReviewPath);
    await commentInList(page, "Zz primer comentario del admin.")
      .getByRole("button", { name: "Borrar tu comentario" })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Borrar comentario" })
      .click();
    await expect(
      commentInList(page, "Zz primer comentario del admin."),
    ).toHaveCount(0);

    await page.goto(placePath);
    await expect(
      reviewCard(page, userReviewBody).getByRole("link", {
        name: "Ver los 3 comentarios",
      }),
    ).toBeVisible();
  });

  test("the detail redirects from the place UUID and is not found with an invalid id or a review of another place", async ({
    page,
  }) => {
    await page.goto(hiddenReviewUuidPath);
    await expect(page).toHaveURL(hiddenReviewPath);

    const reviewId = userReviewPath.split("/").pop() ?? "";
    for (const missingReviewPath of [
      `${placePath}/resenas/no-es-un-id`,
      `/lugares/tacos-el-guero/resenas/${reviewId}`,
    ]) {
      const response = await page.goto(missingReviewPath);
      expect(response?.status()).toBe(404);
      await expect(
        page.getByRole("heading", { level: 1, name: notFoundHeading }),
      ).toBeVisible();
    }
  });

  test("the review detail with the comment form runs without CSP violations", async ({
    page,
  }) => {
    await trackCspViolations(page);
    await signInAs(page, userEmail, userReviewPath);
    await expect(commentForm(page)).toBeVisible();
    await expect(helpfulButton(page, userReviewBody)).toHaveCount(0);

    expect(await readCspViolations(page)).toEqual([]);
  });

  test("when the review is deleted while you write, submitting says it no longer accepts comments", async ({
    page,
    browser,
  }) => {
    await signInAs(page, adminEmail, moderatorReviewPath);
    await commentForm(page)
      .getByLabel("Tu comentario")
      .fill("Zz comentario que llega tarde.");

    const moderatorPage = await browser.newPage();
    await signInAs(moderatorPage, moderatorEmail, placePath);
    await moderatorPage
      .getByRole("button", { name: "Borrar tu reseña" })
      .click();
    await moderatorPage
      .getByRole("alertdialog")
      .getByRole("button", { name: "Borrar reseña" })
      .click();
    await expect(reviewCard(moderatorPage, moderatorReviewBody)).toHaveCount(0);
    await moderatorPage.close();

    await commentForm(page).getByRole("button", { name: "Comentar" }).click();
    await expect(commentForm(page)).toContainText(
      "Esta reseña ya no acepta comentarios.",
    );
  });
});
