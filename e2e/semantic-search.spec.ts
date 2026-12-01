import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";
import { uniquePlaceName } from "./support/places";
import { chooseRating } from "./support/reviews";

const adminEmail = "admin@resenit.test";
const userEmail = "user@resenit.test";
const moderatorEmail = "moderator@resenit.test";
const wordsReview = "El camarón picoso de aquí es el mejor de la ciudad.";
const meaningReview = "Consomé humeante y espeso, perfecto para el frío.";
const meaningSearch = "caldo caliente para el invierno";
const semanticIndexingTimeoutInMs = 90_000;

const placeName = uniquePlaceName();
let placePath = "";

function searchPath(searchText: string, category?: string) {
  const parameters = new URLSearchParams({ q: searchText });
  if (category) {
    parameters.set("categoria", category);
  }
  return `/lugares?${parameters}`;
}

function resultCard(page: Page) {
  return page.getByRole("listitem").filter({ hasText: placeName });
}

async function writeReview(page: Page, email: string, body: string) {
  await signInAs(page, email, `${placePath}/resena`);
  await chooseRating(page, "4 estrellas");
  await page.getByLabel("Tu reseña").fill(body);
  await page.getByRole("button", { name: "Publicar reseña" }).click();
  await expect(page).toHaveURL(placePath);
}

test.describe("search by words and meaning", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ browser }) => {
    const adminPage = await browser.newPage();
    await signInAs(adminPage, adminEmail, "/lugares/nuevo");
    await adminPage.getByLabel("Nombre").fill(placeName);
    await adminPage.getByLabel("Categoría").selectOption("barbacoa");
    await adminPage.getByLabel("Dirección").fill("Calle de Prueba 17");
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

  test("a place found only by its name shows no excerpt", async ({ page }) => {
    await page.goto(searchPath(placeName));

    await expect(resultCard(page)).toBeVisible();
    await expect(resultCard(page).getByText("Lo que dicen:")).toHaveCount(0);
  });

  test("a new review saying camarón picoso is found by searching camaron picosos, with its excerpt", async ({
    page,
  }) => {
    await writeReview(page, userEmail, wordsReview);

    await page.goto(searchPath("camaron picosos"));

    await expect(resultCard(page)).toContainText("Lo que dicen:");
    await expect(resultCard(page)).toContainText(wordsReview);
  });

  test("a new review is found by its meaning, with a search that shares no words with it", async ({
    page,
  }) => {
    await writeReview(page, moderatorEmail, meaningReview);

    await expect(async () => {
      await page.goto(searchPath(meaningSearch, "barbacoa"));
      await expect(resultCard(page)).toContainText(meaningReview, {
        timeout: 1_000,
      });
    }).toPass({ timeout: semanticIndexingTimeoutInMs });
  });
});
