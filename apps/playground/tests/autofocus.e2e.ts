import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  autofocusNames,
  autofocusSectionId,
  replyParameter,
} from "#/src/sections/autofocus-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";
import { opened } from "#/tests/support/opening.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/AutofocusSection.tsx"));
const component = "A control with autofocus";
const clientScript = "**/assets/**/*.js";

function driveOf(page: Page) {
  const section = inSection(page, autofocusSectionId);
  const holds = (field: ReturnType<typeof section.getByLabel>) => () =>
    field.evaluate((element) => element === document.activeElement);
  const subject = section.getByLabel(autofocusNames.subject);
  const text = section.getByLabel(autofocusNames.text);
  const date = section.getByLabel(autofocusNames.date);
  return {
    subject,
    text,
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    focused: { subject: holds(subject), text: holds(text), date: holds(date) },
  };
}

describe("a control with autofocus", () => {
  test("takes the focus each time it comes on the page", async ({ browser, hydrated }) => {
    await focusOn(browser, autofocusSectionId, component);
    const { press, focused } = driveOf(playwrightPage(hydrated));

    await caption(browser, component, "Before. The reply field is not on the page.");
    await press("Write a reply");
    await expect.poll(focused.text).toBe(true);
    await caption(browser, component, "After. The reply field came, and it has the focus.");

    await press("Pick a day");
    await expect.poll(focused.date).toBe(true);
    await caption(browser, component, "A day came later, and it has the focus now.");

    await press("Write a reply");
    await press("Write a reply");
    await expect.poll(focused.text).toBe(true);
    await caption(
      browser,
      component,
      "The reply field left and came back, and has the focus again.",
    );
  });

  test("that the server drew leaves the focus where the user put it before the page's script ran", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const page = playwrightPage(hydrated);
    const { subject, text, focused } = driveOf(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(clientScript, async (route) => {
      await released;
      await route.continue();
    });
    await opened(page, playgroundUrl(app, withParameter(pagePath, replyParameter)), "commit");
    await text.waitFor();
    await subject.click();
    await page.keyboard.type("Hello");
    release();
    await expect
      .poll(() =>
        page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark),
      )
      .toBe(true);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    expect(await focused.subject()).toBe(true);
    await page.unroute(clientScript);
    await focusOn(browser, autofocusSectionId, component);
    await caption(
      browser,
      component,
      "The subject was typed before the script ran. It keeps the focus.",
    );
  });
});
