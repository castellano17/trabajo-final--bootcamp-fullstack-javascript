import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";
import { readCspViolations, trackCspViolations } from "./support/csp";
import { uniquePlaceName } from "./support/places";
import { chooseRating } from "./support/reviews";

const userEmail = "user@resenit.test";
const moderatorEmail = "moderator@resenit.test";
const adminEmail = "admin@resenit.test";
const userReviewBody = "Zz reseña de la usuaria para denunciar.";
const moderatorReviewBody = "Zz reseña del moderador para denunciar.";
const adminReviewBody = "Zz reseña del admin para denunciar.";
const notFoundHeading = "No encontramos esta página";

const placeName = uniquePlaceName();
let placePath = "";

function reviewCard(page: Page, reviewBody: string) {
  return page.getByRole("article").filter({ hasText: reviewBody });
}

function queueRow(page: Page, reviewBody: string) {
  return page.getByRole("article").filter({ hasText: reviewBody });
}

function ratingSummary(page: Page) {
  return page.getByRole("complementary", {
    name: "Resumen de calificaciones",
  });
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

async function reportFrom(
  page: Page,
  reviewBody: string,
  reasonLabel: string,
  details = "",
) {
  await reviewCard(page, reviewBody)
    .getByRole("button", { name: "Denunciar" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Denunciar reseña" });
  await dialog.getByLabel(reasonLabel).check();
  if (details) {
    await dialog.getByLabel("Cuéntanos el motivo").fill(details);
  }
  await dialog.getByRole("button", { name: "Enviar denuncia" }).click();
  return dialog;
}

async function confirmInQueue(
  page: Page,
  reviewBody: string,
  actionLabel: string,
  confirmLabel: string,
) {
  await queueRow(page, reviewBody)
    .getByRole("button", { name: actionLabel })
    .click();
  const confirmDialog = page.getByRole("alertdialog");
  await confirmDialog.getByRole("button", { name: confirmLabel }).click();
  return confirmDialog;
}

test.describe.configure({ mode: "serial" });

test.describe("moderator notifications", () => {
  const notificationPlaceName = uniquePlaceName();
  const moderatorReviewForNotices = "Zz reseña del moderador con aviso.";
  const adminReviewForNotices = "Zz reseña del admin con aviso.";
  let notificationPlacePath = "";

  function moderationLink(page: Page) {
    return page
      .getByRole("navigation", { name: "Cuenta" })
      .getByRole("link", { name: /^Moderación/ });
  }

  async function navigateToPlaces(page: Page) {
    await page
      .getByRole("navigation", { name: "Principal" })
      .getByRole("link", { name: "Taquerías" })
      .click();
    await expect(page).toHaveURL(/\/lugares/);
  }

  async function navigateHome(page: Page) {
    await page
      .getByRole("navigation", { name: "Principal" })
      .getByRole("link", { name: "Inicio" })
      .click();
    await expect(page).toHaveURL("/");
  }

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(notificationPlaceName);
    await adminPage.getByLabel("Categoría").selectOption("guisado");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 13");
    await adminPage.getByRole("button", { name: "Crear lugar" }).click();
    await expect(adminPage).toHaveURL(/\/lugares\/zz-prueba-[a-z0-9-]+$/);
    notificationPlacePath = new URL(adminPage.url()).pathname;
    await adminPage.close();

    for (const review of [
      {
        email: moderatorEmail,
        body: moderatorReviewForNotices,
        stars: "2 estrellas",
      },
      { email: adminEmail, body: adminReviewForNotices, stars: "2 estrellas" },
    ]) {
      const authorPage = await browser.newPage();
      await signInAs(
        authorPage,
        review.email,
        `${notificationPlacePath}/resena`,
      );
      await chooseRating(authorPage, review.stars);
      await authorPage.getByLabel("Tu reseña").fill(review.body);
      await authorPage.getByRole("button", { name: "Publicar reseña" }).click();
      await expect(authorPage).toHaveURL(notificationPlacePath);
      await authorPage.close();
    }
  });

  test.afterAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, notificationPlacePath);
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

  test("a report gives every moderator and admin a counter on their next navigation, opening the queue clears only your own, and a regular user sees none", async ({
    page,
    browser,
  }) => {
    await signInAs(page, moderatorEmail, "/");
    await expect(moderationLink(page)).toHaveText("Moderación");
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/");
    await expect(moderationLink(adminPage)).toHaveText("Moderación");

    const userPage = await browser.newPage();
    await signInAs(userPage, userEmail, notificationPlacePath);
    const firstReport = await reportFrom(
      userPage,
      moderatorReviewForNotices,
      "Spam o publicidad",
    );
    await expect(firstReport).toHaveCount(0);
    await expect(
      userPage.getByRole("link", { name: /^Moderación/ }),
    ).toHaveCount(0);

    await navigateToPlaces(page);
    await expect(moderationLink(page)).toHaveText("Moderación (1)");
    await navigateToPlaces(adminPage);
    await expect(moderationLink(adminPage)).toHaveText("Moderación (1)");

    const secondReport = await reportFrom(
      userPage,
      adminReviewForNotices,
      "Información falsa",
    );
    await expect(secondReport).toHaveCount(0);
    await userPage.close();

    await navigateHome(page);
    await expect(moderationLink(page)).toHaveText("Moderación (2)");

    await moderationLink(page).click();
    await expect(page).toHaveURL("/moderacion");
    await expect(moderationLink(page)).toHaveText("Moderación");
    await navigateHome(page);
    await expect(moderationLink(page)).toHaveText("Moderación");

    await navigateHome(adminPage);
    await expect(moderationLink(adminPage)).toHaveText("Moderación (2)");
    await adminPage.close();
  });
});

test.describe("reports and moderation queue", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(placeName);
    await adminPage.getByLabel("Categoría").selectOption("canasta");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 12");
    await adminPage.getByRole("button", { name: "Crear lugar" }).click();
    await expect(adminPage).toHaveURL(/\/lugares\/zz-prueba-[a-z0-9-]+$/);
    placePath = new URL(adminPage.url()).pathname;
    await adminPage.close();

    for (const review of [
      { email: userEmail, body: userReviewBody, stars: "1 estrella" },
      {
        email: moderatorEmail,
        body: moderatorReviewBody,
        stars: "2 estrellas",
      },
      { email: adminEmail, body: adminReviewBody, stars: "2 estrellas" },
    ]) {
      const authorPage = await browser.newPage();
      await writeReview(authorPage, review);
      await authorPage.close();
    }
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

  test("when the moderator hides a reported review, it leaves the place page and the average and count are recalculated", async ({
    page,
    browser,
  }) => {
    for (const reporterEmail of [moderatorEmail, adminEmail]) {
      const reporterPage = await browser.newPage();
      await signInAs(reporterPage, reporterEmail, placePath);
      await reportFrom(reporterPage, userReviewBody, "Lenguaje ofensivo");
      await expect(
        reviewCard(reporterPage, userReviewBody).getByRole("button", {
          name: "Ya la denunciaste",
        }),
      ).toBeDisabled();
      await reporterPage.close();
    }

    await signInAs(page, moderatorEmail, placePath);
    await expect(ratingSummary(page)).toContainText("1.7");
    await expect(ratingSummary(page)).toContainText("3 reseñas");
    const hiddenReviewPath =
      (await reviewCard(page, userReviewBody)
        .getByRole("link")
        .filter({ has: page.locator("time") })
        .getAttribute("href")) ?? "";

    await page.goto("/moderacion");
    const row = queueRow(page, userReviewBody);
    await expect(row).toContainText("2 denuncias");
    await expect(row).toContainText("Moderador Demo");
    await expect(row).toContainText("Admin Demo");
    const confirmDialog = await confirmInQueue(
      page,
      userReviewBody,
      "Ocultar reseña",
      "Ocultar reseña",
    );
    await expect(confirmDialog).toHaveCount(0);
    await expect(row).toHaveCount(0);

    await page.goto(placePath);
    await expect(reviewCard(page, userReviewBody)).toHaveCount(0);
    await expect(ratingSummary(page)).toContainText("2.0");
    await expect(ratingSummary(page)).toContainText("2 reseñas");

    await page.goto(hiddenReviewPath);
    await expect(
      page.getByText("Esta reseña está oculta por moderación."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Denunciar" })).toHaveCount(
      0,
    );

    await page.goto("/moderacion?vista=ocultas");
    await expect(queueRow(page, userReviewBody)).toBeVisible();

    const authorPage = await browser.newPage();
    await signInAs(authorPage, userEmail, placePath);
    await expect(
      authorPage.getByText("Un moderador ocultó tu reseña."),
    ).toBeVisible();
    await authorPage.close();
  });

  test("a user without the moderator role does not see the link and gets not found, and a visitor is sent to sign in", async ({
    page,
  }) => {
    await page.goto("/moderacion");
    await expect(page).toHaveURL(
      `/iniciar-sesion?next=${encodeURIComponent("/moderacion")}`,
    );

    await signInAs(page, userEmail, placePath);
    await expect(
      page.getByRole("navigation", { name: "Cuenta" }).getByRole("link", {
        name: "Moderación",
      }),
    ).toHaveCount(0);
    const response = await page.goto("/moderacion");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: notFoundHeading }),
    ).toBeVisible();
  });

  test("Denunciar shows on other people's reviews only to signed-in users, never on your own", async ({
    page,
  }) => {
    await page.goto(placePath);
    await expect(page.getByRole("button", { name: "Denunciar" })).toHaveCount(
      0,
    );

    await signInAs(page, moderatorEmail, placePath);
    await expect(
      reviewCard(page, moderatorReviewBody).getByRole("button", {
        name: "Denunciar",
      }),
    ).toHaveCount(0);
    await expect(
      reviewCard(page, adminReviewBody).getByRole("button", {
        name: "Denunciar",
      }),
    ).toBeVisible();
  });

  test("the moderation queue and the report dialog run without CSP violations", async ({
    page,
  }) => {
    await trackCspViolations(page);
    await signInAs(page, moderatorEmail, "/moderacion");
    await page.goto("/moderacion?vista=ocultas");
    await page.goto(placePath);
    await reviewCard(page, adminReviewBody)
      .getByRole("button", { name: "Denunciar" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Denunciar reseña" }),
    ).toBeVisible();

    expect(await readCspViolations(page)).toEqual([]);
  });

  test("reporting with a reason closes the dialog with thanks, and a second tab is told it was already reported", async ({
    page,
    context,
  }) => {
    await signInAs(page, userEmail, placePath);
    const staleTab = await context.newPage();
    await staleTab.goto(placePath);

    const dialog = await reportFrom(
      page,
      moderatorReviewBody,
      "Spam o publicidad",
    );
    await expect(dialog).toHaveCount(0);
    const card = reviewCard(page, moderatorReviewBody);
    await expect(
      card.getByText("Gracias, un moderador la va a revisar."),
    ).toBeVisible();
    await expect(
      card.getByRole("button", { name: "Ya la denunciaste" }),
    ).toBeDisabled();

    const staleDialog = await reportFrom(
      staleTab,
      moderatorReviewBody,
      "Spam o publicidad",
    );
    await expect(staleDialog).toContainText("Ya denunciaste esta reseña.");
  });

  test("the report form asks for a reason and for the text of Otro, and Otro reaches the queue as 'Otro: <text>'", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, placePath);
    await reviewCard(page, moderatorReviewBody)
      .getByRole("button", { name: "Denunciar" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Denunciar reseña" });
    const sendButton = dialog.getByRole("button", { name: "Enviar denuncia" });

    await sendButton.click();
    await expect(dialog).toContainText("Elige un motivo.");
    await dialog.getByLabel("Otro").check();
    await sendButton.click();
    await expect(dialog).toContainText("Cuéntanos el motivo.");

    await dialog
      .getByLabel("Cuéntanos el motivo")
      .fill("Zz copia una reseña de otro lugar");
    await sendButton.click();
    await expect(dialog).toHaveCount(0);

    await page.goto("/moderacion");
    const row = queueRow(page, moderatorReviewBody);
    await expect(row).toContainText("2 denuncias");
    await expect(row).toContainText("Otro: Zz copia una reseña de otro lugar");
    await expect(row).toContainText("Spam o publicidad");
  });

  test("dismissing keeps the review on the place page, and an empty queue says so", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, "/moderacion");
    const confirmDialog = await confirmInQueue(
      page,
      moderatorReviewBody,
      "Descartar",
      "Descartar denuncias",
    );
    await expect(confirmDialog).toHaveCount(0);
    await expect(page.getByText("No hay denuncias pendientes.")).toBeVisible();

    await page.goto(placePath);
    await expect(reviewCard(page, moderatorReviewBody)).toBeVisible();
  });

  test("Volver a mostrar brings the hidden review back with the average recalculated", async ({
    page,
  }) => {
    await signInAs(page, adminEmail, "/moderacion?vista=ocultas");
    const confirmDialog = await confirmInQueue(
      page,
      userReviewBody,
      "Volver a mostrar",
      "Volver a mostrar",
    );
    await expect(confirmDialog).toHaveCount(0);
    await expect(queueRow(page, userReviewBody)).toHaveCount(0);

    await page.goto(placePath);
    await expect(reviewCard(page, userReviewBody)).toBeVisible();
    await expect(ratingSummary(page)).toContainText("1.7");
    await expect(ratingSummary(page)).toContainText("3 reseñas");
  });

  test("when two moderators resolve the same review, the second one is told it has no pending reports", async ({
    page,
    browser,
  }) => {
    const reporterPage = await browser.newPage();
    await signInAs(reporterPage, userEmail, placePath);
    await reportFrom(reporterPage, adminReviewBody, "No habla del lugar");
    await expect(
      reviewCard(reporterPage, adminReviewBody).getByRole("button", {
        name: "Ya la denunciaste",
      }),
    ).toBeDisabled();
    await reporterPage.close();

    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/moderacion");
    await expect(queueRow(adminPage, adminReviewBody)).toBeVisible();

    await signInAs(page, moderatorEmail, "/moderacion");
    const moderatorDialog = await confirmInQueue(
      page,
      adminReviewBody,
      "Ocultar reseña",
      "Ocultar reseña",
    );
    await expect(moderatorDialog).toHaveCount(0);
    await expect(queueRow(page, adminReviewBody)).toHaveCount(0);

    const adminDialog = await confirmInQueue(
      adminPage,
      adminReviewBody,
      "Ocultar reseña",
      "Ocultar reseña",
    );
    await expect(adminDialog).toContainText(
      "Esta reseña ya no tiene denuncias pendientes.",
    );
    await adminPage.close();
  });
});
