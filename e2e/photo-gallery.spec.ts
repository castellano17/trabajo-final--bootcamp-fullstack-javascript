import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";
import { readCspViolations, trackCspViolations } from "./support/csp";
import { uniquePlaceName } from "./support/places";
import { chooseRating, photoFixtureCopies } from "./support/reviews";

const userEmail = "user@resenit.test";
const moderatorEmail = "moderator@resenit.test";
const adminEmail = "admin@resenit.test";
const userName = "Usuaria Demo";
const moderatorName = "Moderador Demo";

const placeName = uniquePlaceName();
let placePath = "";

function thumbnail(page: Page, authorName: string, photoNumber: number) {
  return page.getByRole("button", {
    name: `Foto ${photoNumber} de la reseña de ${authorName}`,
  });
}

function gallery(page: Page, authorName: string) {
  return page.getByRole("dialog", {
    name: `Fotos de la reseña de ${authorName}`,
  });
}

async function writeReviewWithPhotos(
  page: Page,
  {
    email,
    body,
    photoCount,
  }: { email: string; body: string; photoCount: number },
) {
  await signInAs(page, email, `${placePath}/resena`);
  await chooseRating(page, "1 estrella");
  await page.getByLabel("Tu reseña").fill(body);
  await page
    .getByLabel("Elegir fotos")
    .setInputFiles(photoFixtureCopies(photoCount));
  await page.getByRole("button", { name: "Publicar reseña" }).click();
  await expect(page).toHaveURL(placePath);
}

test.describe("review photo gallery", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(placeName);
    await adminPage.getByLabel("Categoría").selectOption("pastor");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 14");
    await adminPage.getByRole("button", { name: "Crear lugar" }).click();
    await expect(adminPage).toHaveURL(/\/lugares\/zz-prueba-[a-z0-9-]+$/);
    placePath = new URL(adminPage.url()).pathname;
    await adminPage.close();

    const userPage = await browser.newPage();
    await writeReviewWithPhotos(userPage, {
      email: userEmail,
      body: "Zz reseña con tres fotos.",
      photoCount: 3,
    });
    await userPage.close();

    const moderatorPage = await browser.newPage();
    await writeReviewWithPhotos(moderatorPage, {
      email: moderatorEmail,
      body: "Zz reseña con una foto.",
      photoCount: 1,
    });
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

  test("tapping the second thumbnail opens that photo, and the arrows move between photos and stop at the ends", async ({
    page,
  }) => {
    await page.goto(placePath);
    await thumbnail(page, userName, 2).click();
    const dialog = gallery(page, userName);
    await expect(dialog.getByText("Foto 2 de 3")).toBeVisible();

    const nextPhoto = dialog.getByRole("button", { name: "Foto siguiente" });
    const previousPhoto = dialog.getByRole("button", { name: "Foto anterior" });
    await nextPhoto.click();
    await expect(dialog.getByText("Foto 3 de 3")).toBeVisible();
    await expect(nextPhoto).toBeDisabled();

    await previousPhoto.click();
    await expect(dialog.getByText("Foto 2 de 3")).toBeVisible();
    await previousPhoto.click();
    await expect(dialog.getByText("Foto 1 de 3")).toBeVisible();
    await expect(previousPhoto).toBeDisabled();
  });

  test("a review with a single photo shows it without arrows, counter or thumbnails", async ({
    page,
  }) => {
    await page.goto(placePath);
    await thumbnail(page, moderatorName, 1).click();
    const dialog = gallery(page, moderatorName);
    await expect(
      dialog.getByRole("img", {
        name: `Foto 1 de la reseña de ${moderatorName}`,
      }),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Foto anterior" }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "Foto siguiente" }),
    ).toHaveCount(0);
    await expect(dialog.getByText("Foto 1 de 1")).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "Ver foto 1" }),
    ).toHaveCount(0);
  });

  test("the arrow keys move between photos with the focus anywhere in the dialog", async ({
    page,
  }) => {
    await page.goto(placePath);
    await thumbnail(page, userName, 1).click();
    const dialog = gallery(page, userName);
    await expect(dialog.getByText("Foto 1 de 3")).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Foto siguiente" }),
    ).toBeEnabled();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("Foto 2 de 3")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("Foto 3 de 3")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByText("Foto 2 de 3")).toBeVisible();
  });

  test("a thumbnail in the row jumps to its photo and is marked as current", async ({
    page,
  }) => {
    await page.goto(placePath);
    await thumbnail(page, userName, 1).click();
    const dialog = gallery(page, userName);
    const thirdThumbnail = dialog.getByRole("button", { name: "Ver foto 3" });

    await thirdThumbnail.click();
    await expect(dialog.getByText("Foto 3 de 3")).toBeVisible();
    await expect(thirdThumbnail).toHaveAttribute("aria-current", "true");
    await expect(
      dialog.getByRole("button", { name: "Ver foto 1" }),
    ).not.toHaveAttribute("aria-current", "true");
  });

  test("Escape or the X close the dialog and the focus returns to the thumbnail that opened it", async ({
    page,
  }) => {
    await page.goto(placePath);
    const secondThumbnail = thumbnail(page, userName, 2);
    await secondThumbnail.click();
    await expect(gallery(page, userName)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(gallery(page, userName)).toHaveCount(0);
    await expect(secondThumbnail).toBeFocused();

    const thirdThumbnail = thumbnail(page, userName, 3);
    await thirdThumbnail.click();
    await gallery(page, userName)
      .getByRole("button", { name: "Cerrar" })
      .click();
    await expect(gallery(page, userName)).toHaveCount(0);
    await expect(thirdThumbnail).toBeFocused();
  });

  test("the photo gallery runs without CSP violations", async ({ page }) => {
    await trackCspViolations(page);
    await page.goto(placePath);
    await thumbnail(page, userName, 1).click();
    await gallery(page, userName)
      .getByRole("button", { name: "Foto siguiente" })
      .click();
    await expect(
      gallery(page, userName).getByText("Foto 2 de 3"),
    ).toBeVisible();

    expect(await readCspViolations(page)).toEqual([]);
  });
});
