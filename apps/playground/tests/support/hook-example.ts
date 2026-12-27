import type { Browser } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";

export function hookExample(browser: Browser, sectionId: string, hook: string) {
  const page = playwrightPage(browser);
  const example = inSection(page, sectionId).getByRole("group", { name: hook, exact: true });
  const field = (name: string) => example.getByLabel(name, { exact: true });
  const button = (name: string) => example.getByRole("button", { name, exact: true });
  return {
    page,
    example,
    field,
    button,
    press: (name: string) => button(name).click(),
    reads: (name: string, text: string) =>
      expect
        .poll(() => example.getByRole("status", { name, exact: true }).textContent())
        .toBe(text),
  };
}
