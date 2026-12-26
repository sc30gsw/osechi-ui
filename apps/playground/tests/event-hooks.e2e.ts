import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/EventHooksSection.tsx"));

const sectionId = "event-hooks";

describe("the event hooks on a freshly hydrated page", () => {
  test("createActiveElement gives the frame while focus is in it, and the body once focus leaves it for nothing", async ({
    browser,
    hydrated,
  }) => {
    const name = "createActiveElement";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const active = section.getByTestId("event-hooks-active");

    await expect.poll(() => active.textContent()).toBe("body");
    await caption(browser, name, "Before: nothing has focus, and the page shows body.");
    await section.getByRole("button", { name: "Add the frame", exact: true }).click();
    await section.frameLocator("iframe").getByLabel("Field in the frame", { exact: true }).click();
    await expect.poll(() => active.textContent()).toBe("iframe");
    await caption(browser, name, "After a click in the frame's field: the page shows iframe.");
    await section.getByText("An empty place that takes no focus", { exact: true }).click();
    await expect.poll(() => active.textContent()).toBe("body");
    await caption(browser, name, "After a click on an empty place: the page shows body again.");
  });

  test("createActiveElement stops at the shadow host without deep, and follows a removed field with triggerOnRemoval", async ({
    browser,
    hydrated,
  }) => {
    const name = "createActiveElement";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const active = section.getByTestId("event-hooks-active");
    const field = section.getByLabel("Field in the shadow root", { exact: true });

    await field.click();
    await expect.poll(() => active.textContent()).toBe("Field in the shadow root");
    await caption(browser, name, "With deep: the page shows the field in the shadow root.");
    await section.getByLabel("deep", { exact: true }).uncheck();
    await field.click();
    await expect.poll(() => active.textContent()).toBe("Shadow host");
    await caption(browser, name, "Without deep: the page shows the shadow host.");
    await section.getByLabel("Field that Enter removes", { exact: true }).press("Enter");
    await expect.poll(() => active.textContent()).toBe("body");
    await caption(browser, name, "After Enter removes the focused field: the page shows body.");
  });

  test("createEventListener hears each element its ref is on, gives it as this, and keeps the rest when one leaves", async ({
    browser,
    hydrated,
  }) => {
    const name = "createEventListener";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const heard = section.getByTestId("event-hooks-heard");
    const like = section.getByRole("button", { name: "Like", exact: true });

    await caption(browser, name, "Before: one ref is on Like and on Share. No click is heard yet.");
    await like.click();
    await section.getByRole("button", { name: "Share", exact: true }).click();
    await expect.poll(() => heard.textContent()).toBe("Like, Share");
    await caption(browser, name, "After a click on each: both are heard, Like, Share.");
    await section.getByRole("button", { name: "Show or remove Share", exact: true }).click();
    await like.click();
    await expect.poll(() => heard.textContent()).toBe("Like, Share, Like");
    await caption(browser, name, "After Share leaves the page: Like is still heard.");
  });
});
