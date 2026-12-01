import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";
import { readCspViolations, trackCspViolations } from "./support/csp";
import { uniquePlaceName } from "./support/places";
import { chooseRating } from "./support/reviews";

const userEmail = "user@resenit.test";
const moderatorEmail = "moderator@resenit.test";
const adminEmail = "admin@resenit.test";
const userReviewBody = "Zz reseña en vivo de la usuaria.";
const editedUserReviewBody = "Zz reseña en vivo de la usuaria, editada.";
const liveUpdateTimeout = 15_000;
const quietPeriodInMilliseconds = 2_000;

const placeName = uniquePlaceName();
let placePath = "";
let reviewPath = "";

function liveStatus(page: Page) {
  return page.locator("[data-live-status]");
}

async function openLive(page: Page, path: string) {
  await page.goto(path);
  await expect(liveStatus(page)).toHaveAttribute(
    "data-live-status",
    "subscribed",
    { timeout: liveUpdateTimeout },
  );
  await page.evaluate(() => Object.assign(window, { openedWithoutReload: 1 }));
}

async function expectNoReload(page: Page) {
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { openedWithoutReload?: number })
          .openedWithoutReload,
    ),
  ).toBe(1);
}

function reviewCard(page: Page, reviewBody: string) {
  return page.getByRole("article").filter({ hasText: reviewBody });
}

function commentForm(page: Page) {
  return page.getByRole("form", { name: "Comentar" });
}

function serverActionResponse(page: Page) {
  return page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
}

async function signedInPage(
  browserPage: Promise<Page>,
  email: string,
  path: string,
) {
  const page = await browserPage;
  await signInAs(page, email, path);
  return page;
}

async function postComment(page: Page, commentBody: string) {
  await commentForm(page).getByLabel("Tu comentario").fill(commentBody);
  await commentForm(page).getByRole("button", { name: "Comentar" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: commentBody }),
  ).toBeVisible();
}

test.describe("live reviews and comments", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(placeName);
    await adminPage.getByLabel("Categoría").selectOption("suadero");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 11");
    await adminPage.getByRole("button", { name: "Crear lugar" }).click();
    await expect(adminPage).toHaveURL(/\/lugares\/zz-prueba-[a-z0-9-]+$/);
    placePath = new URL(adminPage.url()).pathname;
    await adminPage.close();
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

  test("when another user publishes a review, a visitor sees it without reloading, with the new average and count", async ({
    page,
    browser,
  }) => {
    await openLive(page, placePath);
    await expect(page.getByText("Todavía no hay reseñas.")).toBeVisible();

    const userPage = await signedInPage(
      browser.newPage(),
      userEmail,
      `${placePath}/resena`,
    );
    await chooseRating(userPage, "1 estrella");
    await userPage.getByLabel("Tu reseña").fill(userReviewBody);
    await userPage.getByRole("button", { name: "Publicar reseña" }).click();
    await expect(userPage).toHaveURL(placePath);
    await userPage.close();

    await expect(reviewCard(page, userReviewBody)).toBeVisible({
      timeout: liveUpdateTimeout,
    });
    const ratingSummary = page.getByRole("complementary", {
      name: "Resumen de calificaciones",
    });
    await expect(ratingSummary).toContainText("1.0");
    await expect(ratingSummary).toContainText("1 reseña");
    await expectNoReload(page);

    reviewPath =
      (await reviewCard(page, userReviewBody)
        .getByRole("link")
        .filter({ has: page.locator("time") })
        .getAttribute("href")) ?? "";
  });

  test("when the realtime connection is blocked, the page works as today without console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    await page.routeWebSocket(/\/realtime\//, (webSocket) => webSocket.close());

    await page.goto(placePath);
    await expect(reviewCard(page, userReviewBody)).toBeVisible();
    await expect(liveStatus(page)).not.toHaveAttribute(
      "data-live-status",
      "subscribed",
    );

    await page.goto(reviewPath);
    await expect(commentForm(page)).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Inicia sesión para comentar" }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("when another user comments a review, the comment shows in its preview on the place page without reloading", async ({
    page,
    browser,
  }) => {
    await openLive(page, placePath);

    const moderatorPage = await signedInPage(
      browser.newPage(),
      moderatorEmail,
      reviewPath,
    );
    await postComment(moderatorPage, "Zz comentario en vivo del moderador.");
    await moderatorPage.close();

    await expect(reviewCard(page, userReviewBody)).toContainText(
      "Zz comentario en vivo del moderador.",
      { timeout: liveUpdateTimeout },
    );
    await expectNoReload(page);
  });

  test("when another user marks a review as helpful, its counter changes on the place page without reloading", async ({
    page,
    browser,
  }) => {
    await openLive(page, placePath);
    const visitorCounter = reviewCard(page, userReviewBody).getByRole("link", {
      name: /^Útil/,
    });
    await expect(visitorCounter).toHaveText("Útil (0)");

    const moderatorPage = await signedInPage(
      browser.newPage(),
      moderatorEmail,
      placePath,
    );
    await Promise.all([
      serverActionResponse(moderatorPage),
      reviewCard(moderatorPage, userReviewBody)
        .getByRole("button", { name: /^Útil/ })
        .click(),
    ]);
    await moderatorPage.close();

    await expect(visitorCounter).toHaveText("Útil (1)", {
      timeout: liveUpdateTimeout,
    });
    await expectNoReload(page);
  });

  test("when the author edits their review, the new text and rating show without reloading", async ({
    page,
    browser,
  }) => {
    await openLive(page, placePath);

    const userPage = await signedInPage(
      browser.newPage(),
      userEmail,
      `${placePath}/resena`,
    );
    await chooseRating(userPage, "2 estrellas");
    await userPage.getByLabel("Tu reseña").fill(editedUserReviewBody);
    await userPage.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(userPage).toHaveURL(placePath);
    await userPage.close();

    const editedCard = reviewCard(page, editedUserReviewBody);
    await expect(editedCard).toBeVisible({ timeout: liveUpdateTimeout });
    await expect(
      editedCard.getByRole("img", { name: "2.0 de 5 estrellas" }),
    ).toBeVisible();
    await expectNoReload(page);
  });

  test("when a review of another place changes, the page does not refresh", async ({
    page,
    browser,
  }) => {
    await openLive(page, placePath);
    const refreshRequests: string[] = [];
    page.on("request", (request) => {
      const headers = request.headers();
      if (headers["rsc"] === "1" && !headers["next-router-prefetch"]) {
        refreshRequests.push(request.url());
      }
    });

    const adminPage = await signedInPage(
      browser.newPage(),
      adminEmail,
      "/lugares/tacos-el-guero",
    );
    const otherPlaceVote = reviewCard(adminPage, "Muy buenos tacos").getByRole(
      "button",
      { name: /^Útil/ },
    );
    for (let toggle = 0; toggle < 2; toggle += 1) {
      await Promise.all([
        serverActionResponse(adminPage),
        otherPlaceVote.click(),
      ]);
    }
    await adminPage.close();

    await page.waitForTimeout(quietPeriodInMilliseconds);
    expect(refreshRequests).toEqual([]);
  });

  test("on the review detail, a new comment, a helpful vote and a deleted comment show without reloading", async ({
    page,
    browser,
  }) => {
    await openLive(page, reviewPath);
    const comments = page.getByRole("region", { name: "Comentarios" });

    const adminPage = await signedInPage(
      browser.newPage(),
      adminEmail,
      reviewPath,
    );
    await postComment(adminPage, "Zz comentario en vivo del admin.");
    await expect(comments).toContainText("Zz comentario en vivo del admin.", {
      timeout: liveUpdateTimeout,
    });

    await Promise.all([
      serverActionResponse(adminPage),
      adminPage.getByRole("button", { name: /^Útil/ }).click(),
    ]);
    await expect(page.getByRole("link", { name: /^Útil/ })).toHaveText(
      "Útil (2)",
      { timeout: liveUpdateTimeout },
    );

    const adminComment = adminPage
      .getByRole("listitem")
      .filter({ hasText: "Zz comentario en vivo del admin." });
    await adminComment
      .getByRole("button", { name: "Borrar tu comentario" })
      .click();
    await adminPage
      .getByRole("alertdialog")
      .getByRole("button", { name: "Borrar comentario" })
      .click();
    await expect(adminComment).toHaveCount(0);
    await adminPage.close();

    await expect(comments).not.toContainText(
      "Zz comentario en vivo del admin.",
      { timeout: liveUpdateTimeout },
    );
    await expectNoReload(page);
  });

  test("a change that arrives while you write a comment keeps what you wrote", async ({
    page,
    browser,
  }) => {
    await signInAs(page, userEmail, reviewPath);
    await expect(liveStatus(page)).toHaveAttribute(
      "data-live-status",
      "subscribed",
      { timeout: liveUpdateTimeout },
    );
    const commentField = commentForm(page).getByLabel("Tu comentario");
    await commentField.fill("Zz borrador que no se pierde.");

    const moderatorPage = await signedInPage(
      browser.newPage(),
      moderatorEmail,
      reviewPath,
    );
    await postComment(moderatorPage, "Zz comentario mientras escribes.");
    await moderatorPage.close();

    await expect(
      page.getByRole("region", { name: "Comentarios" }),
    ).toContainText("Zz comentario mientras escribes.", {
      timeout: liveUpdateTimeout,
    });
    await expect(commentField).toHaveValue("Zz borrador que no se pierde.");
  });

  test("the place page and the review detail with a live connection run without CSP violations", async ({
    page,
  }) => {
    await trackCspViolations(page);
    await openLive(page, placePath);
    await openLive(page, reviewPath);

    expect(await readCspViolations(page)).toEqual([]);
  });
});
