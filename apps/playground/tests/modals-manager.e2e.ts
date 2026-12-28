import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  answers,
  headings,
  inside,
  modalsManagerId,
  nothingYet,
  openers,
  portalId,
  type Setting,
} from "#/src/sections/modals-manager-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/ModalsManagerSection.tsx"));

const component = "ModalsProvider";

function managerOn(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, modalsManagerId);
  const dialog = inSection(page, portalId).locator("[role=dialog]:popover-open");
  const heading = dialog.locator("h2");
  return {
    page,
    dialog,
    open: async (name: string) => {
      await section.getByRole("button", { name, exact: true }).click();
      await settled(page);
    },
    set: (setting: Setting) => section.getByRole("button", { name: setting, exact: true }).click(),
    press: async (name: string) => {
      await dialog.getByRole("button", { name, exact: true }).click();
      await settled(page);
    },
    shows: async (name: string) => {
      await expect.poll(() => heading.textContent()).toBe(name);
      expect(await dialog.count(), "one dialog is open").toBe(1);
    },
    closed: () => expect.poll(() => dialog.count()).toBe(0),
    told: () => section.locator("output").textContent(),
    holdsFocus: () => dialog.evaluate((node) => node.contains(document.activeElement)),
  };
}

describe("ModalsProvider in a freshly hydrated page", () => {
  test("a confirm modal asks, tells the app the answer, and closes, or stays open when told to", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, modalsManagerId, component);
    const { open, press, set, shows, closed, told } = managerOn(hydrated);
    await caption(
      browser,
      component,
      "Confirm: before. No modal is open and the app was told nothing.",
    );
    await closed();
    expect(await told()).toBe(nothingYet);

    await open(openers.confirm);
    await shows(headings.confirm);
    await caption(
      browser,
      component,
      "Confirm: after a press. One function call opened the question.",
    );
    await press(answers.confirm);
    await closed();
    expect(await told()).toBe("confirmed, closed");
    await caption(browser, component, "Delete: the app is told confirmed, then closed.");

    await open(openers.confirm);
    await press(answers.cancel);
    await closed();
    expect(await told()).toBe("confirmed, closed, canceled, closed");
    await caption(browser, component, "Keep it: the app is told canceled, then closed.");

    await set("Stay open on confirm");
    await open(openers.confirm);
    await caption(browser, component, "closeOnConfirm false: before the press on Delete.");
    await press(answers.confirm);
    await shows(headings.confirm);
    await caption(
      browser,
      component,
      "closeOnConfirm false: after the press the modal is still open.",
    );
    await press(answers.cancel);
    await closed();
  });

  test("a modal opened from a modal takes its place, keeps focus inside, and gives it back when it closes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, modalsManagerId, component);
    const { page, open, press, shows, closed, told, holdsFocus } = managerOn(hydrated);
    await open(openers.content);
    await shows(headings.content);
    await caption(browser, component, "Two modals: before. The message is open.");
    await press(inside.another);
    await shows(headings.confirm);
    await caption(browser, component, "Two modals: after. The question took the message's place.");
    await expect.poll(holdsFocus).toBe(true);
    await page.keyboard.press("Tab");
    expect(await holdsFocus()).toBe(true);

    await page.keyboard.press("Escape");
    await shows(headings.content);
    expect(await told()).toBe("closed");
    await expect.poll(holdsFocus).toBe(true);
    await caption(browser, component, "Escape: the question closed and the message is back.");

    await press(inside.closeAll);
    await closed();
    expect(await told()).toBe("closed, message closed");
    await caption(browser, component, "Close all: no modal is open.");

    await open(openers.nested);
    await press(answers.confirm);
    await shows(headings.again);
    await caption(browser, component, "Asked twice: the second question is over the first.");
    await press(answers.confirm);
    await closed();
    expect(await told()).toBe("closed, message closed, second closed, first closed");
    await caption(browser, component, "Close all told the second question, then the first.");
  });

  test("a registered modal, an open modal and a call outside components show what the app gives them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, modalsManagerId, component);
    const { page, dialog, open, press, set, shows, closed } = managerOn(hydrated);
    await open(openers.registered);
    await shows(headings.registered);
    await expect.poll(() => dialog.textContent()).toContain("Hello, Aya.");
    await caption(browser, component, "Registered modal: before the update it greets Aya.");
    await press(inside.greet);
    await expect.poll(() => dialog.textContent()).toContain("Hello, Ren.");
    await caption(browser, component, "Registered modal: after the update it greets Ren.");
    await page.keyboard.press("Escape");
    await closed();

    await open(openers.updating);
    await shows(headings.waiting);
    await page.keyboard.press("Escape");
    await settled(page);
    await shows(headings.waiting);
    await caption(browser, component, "Update: before. Escape does not close the working modal.");
    await press(inside.finish);
    await shows(headings.done);
    await caption(browser, component, "Update: after. The heading says Done and Escape closes it.");
    await page.keyboard.press("Escape");
    await closed();

    const top = () => dialog.evaluate((node) => node.getBoundingClientRect().top);
    await open(openers.outside);
    await shows(headings.outside);
    const before = await top();
    await caption(browser, component, "Centered off: the modal is near the top.");
    await page.keyboard.press("Escape");
    await closed();
    await set("Centered");
    await open(openers.outside);
    expect(await top()).toBeGreaterThan(before + 50);
    await caption(browser, component, "Centered on, through modalProps: it is in the middle.");
    await page.keyboard.press("Escape");
    await closed();
  });
});
