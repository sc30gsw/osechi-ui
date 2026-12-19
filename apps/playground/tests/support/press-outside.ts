import type { Page } from "playwright";

export async function pressOutside(page: Page): Promise<void> {
  const size = page.viewportSize();
  if (size === null) throw new Error("the page has no viewport.");
  await page.mouse.click(size.width - 6, size.height - 6);
}
