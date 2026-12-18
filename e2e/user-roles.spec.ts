import { expect, test, type Page } from "@playwright/test";

import {
  accountNavigation,
  createConfirmedUser,
  signInAs,
  signOut,
  submitSignIn,
} from "./support/auth";
import { readCspViolations, trackCspViolations } from "./support/csp";

const usersPath = "/usuarios";
const adminEmail = "admin@resenit.test";
const notFoundHeading = "No encontramos esta página";

function userRow(page: Page, displayName: string) {
  return page.getByRole("article").filter({ hasText: displayName });
}

async function changeRole(page: Page, displayName: string, label: string) {
  await userRow(page, displayName).getByRole("button", { name: label }).click();
  const confirmDialog = page.getByRole("alertdialog");
  await confirmDialog.getByRole("button", { name: label }).click();
  await expect(confirmDialog).toBeHidden();
}

test("an admin makes someone a moderator and removes the role", async ({
  page,
  request,
}) => {
  test.slow();
  await trackCspViolations(page);
  const account = await createConfirmedUser(
    page,
    request,
    `roles-${Date.now()}`,
  );

  await signInAs(page, adminEmail, "/");
  await accountNavigation(page).getByRole("link", { name: "Usuarios" }).click();
  await expect(page.getByRole("heading", { name: "Usuarios" })).toBeVisible();
  await page.getByLabel("Buscar").fill(account.displayName);
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/q=/);

  await changeRole(page, account.displayName, "Hacer moderador");
  await expect(
    userRow(page, account.displayName).getByText("Moderador", { exact: true }),
  ).toBeVisible();
  const filteredUsersUrl = page.url();
  expect(await readCspViolations(page)).toEqual([]);
  await signOut(page);

  await submitSignIn(page, account);
  await expect(
    accountNavigation(page).getByRole("link", { name: /^Moderación/ }),
  ).toBeVisible();
  await expect(
    accountNavigation(page).getByRole("link", { name: "Usuarios" }),
  ).toHaveCount(0);
  await page.goto(usersPath);
  await expect(
    page.getByRole("heading", { name: notFoundHeading }),
  ).toBeVisible();
  await signOut(page);

  await signInAs(page, adminEmail, "/");
  await page.goto(filteredUsersUrl);
  await changeRole(page, account.displayName, "Quitar moderador");
  await expect(
    userRow(page, account.displayName).getByText("Usuario", { exact: true }),
  ).toBeVisible();
});

test("an admin cannot change their own role", async ({ page }) => {
  await signInAs(page, adminEmail, "/");
  await page.goto(`${usersPath}?q=Admin+Demo`);
  const ownRow = userRow(page, "Admin Demo");
  await expect(ownRow.getByText("Tu cuenta")).toBeVisible();
  await expect(ownRow.getByRole("button")).toHaveCount(0);
});

test("visitors are sent to sign in", async ({ page }) => {
  await page.goto(usersPath);
  await expect(page).toHaveURL("/iniciar-sesion?next=%2Fusuarios");
});
