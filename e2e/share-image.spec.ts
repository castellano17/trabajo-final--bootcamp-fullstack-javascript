import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./support/auth";

const siteOrigin = "http://localhost:3100";
const tacosElGueroPath = "/lugares/tacos-el-guero";
const userEmail = "user@resenit.test";
const maxShareImageBytes = 300 * 1024;

function imageUrlPattern(path: string) {
  return new RegExp(`^${siteOrigin}${path}/opengraph-image(\\?|$)`);
}

function pngDimensions(image: Buffer) {
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) };
}

async function expectDeclaredImage(page: Page, imagePath: string) {
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    imageUrlPattern(imagePath),
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
}

test("the place share image answers without cookies or redirects, as a 1200×630 PNG under 300 KB", async ({
  playwright,
}) => {
  const crawler = await playwright.request.newContext({ baseURL: siteOrigin });
  expect((await crawler.storageState()).cookies).toEqual([]);

  const response = await crawler.get(`${tacosElGueroPath}/opengraph-image`, {
    maxRedirects: 0,
  });

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  const image = await response.body();
  expect(pngDimensions(image)).toEqual({ width: 1200, height: 630 });
  expect(image.length).toBeLessThan(maxShareImageBytes);
  await crawler.dispose();
});

test("a place that does not exist has no share image", async ({
  playwright,
}) => {
  const crawler = await playwright.request.newContext({ baseURL: siteOrigin });

  const response = await crawler.get(
    "/lugares/no-existe-este-lugar/opengraph-image",
    { maxRedirects: 0 },
  );

  expect(response.status()).toBe(404);
  await crawler.dispose();
});

test("the place page declares its card as an absolute 1200×630 og:image", async ({
  page,
}) => {
  await page.goto(tacosElGueroPath);

  await expectDeclaredImage(page, tacosElGueroPath);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
    "content",
    "1200",
  );
  await expect(
    page.locator('meta[property="og:image:height"]'),
  ).toHaveAttribute("content", "630");
});

test("a review detail declares the card of its place", async ({ page }) => {
  await page.goto(tacosElGueroPath);
  const reviewDetailPath = await page
    .locator(`a[href^="${tacosElGueroPath}/resenas/"]`)
    .first()
    .getAttribute("href");

  await page.goto(reviewDetailPath ?? "");

  await expectDeclaredImage(page, tacosElGueroPath);
});

test("the home page, the listing and the profile declare the site image", async ({
  page,
}) => {
  for (const path of ["/", "/lugares"]) {
    await page.goto(path);
    await expectDeclaredImage(page, "");
  }

  await signInAs(page, userEmail, "/perfil");
  await expectDeclaredImage(page, "");
});
