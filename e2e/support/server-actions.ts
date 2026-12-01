import type { Page } from "@playwright/test";

const actionWithoutArguments = "[]";

export function serverActionResponse(page: Page) {
  return page.waitForResponse((response) => {
    const request = response.request();
    return (
      request.method() === "POST" &&
      request.postData() !== actionWithoutArguments
    );
  });
}
