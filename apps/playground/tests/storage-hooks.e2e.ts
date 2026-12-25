import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { opened } from "#/tests/support/opening.ts";

const test = base.extend(showsOnly("../src/sections/StorageHooksSection.tsx"));

const sectionId = "storage-hooks";

function noteOn(page: Pick<Page, "locator">) {
  const section = inSection(page, sectionId);
  return {
    section,
    field: section.getByLabel("Note", { exact: true }),
    preview: section.getByTestId("storage-hooks-preview"),
  };
}

async function samePageInAFrame(page: Page) {
  const title = "The same page again";
  await inSection(page, sectionId).evaluate((section, named) => {
    const frame = document.createElement("iframe");
    frame.title = named;
    frame.src = window.location.pathname;
    frame.width = "900";
    frame.height = "360";
    section.append(frame);
  }, title);
  const frame = page.frameLocator(`iframe[title="${title}"]`);
  await frame.locator(`html[${hydratedMark}]`).waitFor();
  return noteOn(frame);
}

describe("the storage hooks on a freshly hydrated page", () => {
  test("createLocalStorage keeps a typed note for every component on its key, over a reload, until it is removed", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const name = "createLocalStorage";
    await focusOn(browser, sectionId, name);
    const { section, field, preview } = noteOn(playwrightPage(hydrated));

    await expect.poll(() => preview.textContent()).toBe("No note yet");
    await expect
      .poll(() =>
        playwrightPage(hydrated).evaluate(() => [
          localStorage.getItem("osechi-note-work"),
          sessionStorage.getItem("osechi-checkout-step"),
        ]),
      )
      .toEqual(['"No note yet"', "1"]);
    await caption(browser, name, "Before: no note is typed, and both parts show the default.");
    await field.fill("Buy rice");
    await expect.poll(() => preview.textContent()).toBe("Buy rice");
    await caption(browser, name, "After typing: the preview, another component, shows the note.");
    await opened(playwrightPage(hydrated), playgroundUrl(app, pagePath), "hydrated");
    await focusOn(browser, sectionId, name);
    await expect.poll(() => field.inputValue()).toBe("Buy rice");
    await caption(browser, name, "After a reload: the note is still there.");
    await section.getByRole("button", { name: "Remove the note", exact: true }).click();
    await expect.poll(() => preview.textContent()).toBe("No note yet");
    await section.getByRole("button", { name: "Read the stored note once", exact: true }).click();
    await expect
      .poll(() => section.getByTestId("storage-hooks-read").textContent())
      .toBe("nothing stored");
    await caption(browser, name, "After Remove: the default is back, and nothing is stored.");
  });

  test("createLocalStorage follows another page of the origin, and without sync a component keeps its value", async ({
    browser,
    hydrated,
  }) => {
    const name = "createLocalStorage";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const { section, field, preview } = noteOn(page);
    const other = await samePageInAFrame(page);

    await caption(browser, name, "Before: the same page is open again in a frame below.");
    await other.field.fill("From the other page");
    await expect.poll(() => field.inputValue()).toBe("From the other page");
    await expect.poll(() => preview.textContent()).toBe("From the other page");
    await caption(browser, name, "After typing in the frame: this page shows it.");
    await section.getByLabel("sync the preview", { exact: true }).uncheck();
    await other.field.fill("Changed again");
    await expect.poll(() => field.inputValue()).toBe("Changed again");
    expect(await preview.textContent()).toBe("From the other page");
    await caption(browser, name, "With sync off: the preview keeps the value it had.");
  });

  test("createLocalStorage moves to the value of the new key when its key changes", async ({
    browser,
    hydrated,
  }) => {
    const name = "createLocalStorage";
    await focusOn(browser, sectionId, name);
    const { section, field, preview } = noteOn(playwrightPage(hydrated));
    const owner = section.getByRole("combobox", { name: "Note of", exact: true });

    await field.fill("Send the report");
    await caption(browser, name, "Before: the note of work is typed.");
    await owner.selectOption("home");
    await expect.poll(() => preview.textContent()).toBe("No note yet");
    await caption(browser, name, "After choosing home: its own key, with no note yet.");
    await owner.selectOption("work");
    await expect.poll(() => preview.textContent()).toBe("Send the report");
    await caption(browser, name, "After choosing work again: the note of work is back.");
  });

  test("createSessionStorage keeps the step over a reload, until it is started over", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const name = "createSessionStorage";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const step = inSection(page, sectionId).getByTestId("storage-hooks-step");
    const next = inSection(page, sectionId).getByRole("button", { name: "Next step", exact: true });

    await expect.poll(() => step.textContent()).toBe("1");
    await caption(browser, name, "Before: step 1.");
    await next.click();
    await next.click();
    await expect.poll(() => step.textContent()).toBe("3");
    await opened(page, playgroundUrl(app, pagePath), "hydrated");
    await focusOn(browser, sectionId, name);
    await expect.poll(() => step.textContent()).toBe("3");
    await caption(browser, name, "After two presses and a reload: step 3.");
    await inSection(page, sectionId)
      .getByRole("button", { name: "Start over", exact: true })
      .click();
    await expect.poll(() => step.textContent()).toBe("1");
    await caption(browser, name, "After Start over: step 1 again.");
  });

  test("createHash writes the hash into the address and follows the browser's Back", async ({
    browser,
    hydrated,
  }) => {
    const name = "createHash";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const hash = section.getByTestId("storage-hooks-hash");

    await expect.poll(() => hash.textContent()).toBe("none");
    await caption(browser, name, "Before: the address has no hash.");
    await section.getByRole("button", { name: "Open install", exact: true }).click();
    await expect.poll(() => hash.textContent()).toBe("#install");
    await section.getByRole("button", { name: "Open usage", exact: true }).click();
    await expect.poll(() => hash.textContent()).toBe("#usage");
    expect(new URL(page.url()).hash).toBe("#usage");
    await caption(browser, name, "After Open install and Open usage: the address ends in #usage.");
    await page.goBack();
    await expect.poll(() => hash.textContent()).toBe("#install");
    await caption(browser, name, "After Back: the page shows #install.");
  });
});
