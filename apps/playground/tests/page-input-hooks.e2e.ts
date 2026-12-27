import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { hookExample } from "#/tests/support/hook-example.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PageInputHooksSection.tsx"));

const sectionId = "page-input-hooks";

describe("the page and input hooks on a freshly hydrated page", () => {
  test("createHotkeys runs a shortcut from anywhere on the page, and from a field only when asked", async ({
    hydrated,
  }) => {
    const hook = "createHotkeys";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Last shortcut", "none");
    await caption(hydrated, hook, "Before: no shortcut was pressed.");
    await field("Message").focus();
    await page.keyboard.press("Control+j");
    await reads("Last shortcut", "none");
    await page.keyboard.press("Control+Enter");
    await reads("Last shortcut", "message sent");
    await caption(
      hydrated,
      hook,
      "After Ctrl+J and Ctrl+Enter in the field: only the field's own ran.",
    );
    await press("Listen while I type too");
    await field("Message").focus();
    await page.keyboard.press("Control+j");
    await reads("Last shortcut", "search");
    await page.keyboard.press("Alt+KeyK");
    await reads("Last shortcut", "keyboard help");
    await field("Note").focus();
    await page.keyboard.press("Control+j");
    await reads("Last shortcut", "search");
    await press("Listen while I type too");
    await page.keyboard.press("Alt+KeyK");
    await reads("Last shortcut", "keyboard help");
    await field("Note").focus();
    await page.keyboard.press("Control+j");
    await reads("Last shortcut", "keyboard help");
    await field("Message").focus();
    await page.keyboard.press("Control+Enter");
    await reads("Last shortcut", "message sent");
    await caption(
      hydrated,
      hook,
      "After listening while typing, then not: fields are left alone again.",
    );
  });

  test("createWindowEvent hears keys anywhere on the page, then presses once the event changes", async ({
    hydrated,
  }) => {
    const hook = "createWindowEvent";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, reads } = hookExample(hydrated, sectionId, hook);

    await caption(hydrated, hook, "Before: it listens to keys.");
    await page.keyboard.press("a");
    await reads("Last event", "key a");
    await page.keyboard.press("Space");
    await reads("Last event", "key Space");
    await press("Listen to presses");
    await press("Listen to presses");
    await reads("Last event", "press of a mouse");
    await page.keyboard.press("b");
    await reads("Last event", "press of a mouse");
    await caption(hydrated, hook, "After the change: it hears presses and no key.");
  });

  test("createDocumentVisibility tells when the page is hidden and shown again", async ({
    hydrated,
  }) => {
    const hook = "createDocumentVisibility";
    await focusOn(hydrated, sectionId, hook);
    const { page, reads } = hookExample(hydrated, sectionId, hook);

    const turn = (state: DocumentVisibilityState) =>
      page.evaluate((next) => {
        Object.defineProperty(document, "visibilityState", { configurable: true, value: next });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);

    await reads("This page", "visible");
    await caption(hydrated, hook, "Before: the page is visible.");
    await turn("hidden");
    await reads("This page", "hidden");
    await turn("visible");
    await reads("This page", "visible");
    await reads("Before the last change", "hidden");
    await caption(hydrated, hook, "After the page was hidden and came back: visible.");
  });

  test("createPageLeave counts each time the pointer leaves the page", async ({ hydrated }) => {
    const hook = "createPageLeave";
    await focusOn(hydrated, sectionId, hook);
    const { page, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Times the pointer left", "0");
    await caption(hydrated, hook, "Before: the pointer has not left.");
    await page.evaluate(() => document.documentElement.dispatchEvent(new MouseEvent("mouseleave")));
    await reads("Times the pointer left", "1");
    await caption(hydrated, hook, "After the pointer left the page: once.");
  });

  test("createTextSelection tells the text that is selected on the page", async ({ hydrated }) => {
    const hook = "createTextSelection";
    await focusOn(hydrated, sectionId, hook);
    const { example, page, reads } = hookExample(hydrated, sectionId, hook);

    await reads("Selected text", "");
    await caption(hydrated, hook, "Before: no text is selected.");
    await example
      .getByText("Select a part of this sentence.", { exact: true })
      .evaluate((text) => window.getSelection()?.selectAllChildren(text));
    await reads("Selected text", "Select a part of this sentence.");
    await caption(hydrated, hook, "After a selection: its text.");
    await page.evaluate(() => window.getSelection()?.removeAllRanges());
    await reads("Selected text", "");
  });

  test("createMutationObserver sees a new item in a list, and a new name when asked", async ({
    hydrated,
  }) => {
    const hook = "createMutationObserver";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field, example } = hookExample(hydrated, sectionId, hook);

    await reads("Changes seen", "0");
    await caption(hydrated, hook, "Before: it watches the list, not the names.");
    await press("Rename the first guest");
    await expect.poll(() => example.getByText("Ren", { exact: true }).count()).toBe(1);
    await press("Add a guest");
    await reads("Changes seen", "1");
    await field("Watch the names too").check();
    await press("Rename the first guest");
    await reads("Changes seen", "2");
    await field("Watch the names too").uncheck();
    await press("Rename the first guest");
    await expect.poll(() => example.getByText("Ren", { exact: true }).count()).toBe(1);
    await reads("Changes seen", "2");
    await caption(hydrated, hook, "After a new guest and a watched new name: two changes.");
  });

  test("createMutationObserverTarget sees a change of the lamp it watches, and moves to another", async ({
    hydrated,
  }) => {
    const hook = "createMutationObserverTarget";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Last change seen", "none");
    await caption(hydrated, hook, "Before: it watches the lamp in the hall.");
    await press("Lamp in the hall");
    await reads("Last change seen", "Lamp in the hall is on");
    await press("Lamp in the kitchen");
    await reads("Last change seen", "Lamp in the hall is on");
    await field("Watch the kitchen, not the hall").check();
    await press("Lamp in the kitchen");
    await reads("Last change seen", "Lamp in the kitchen is off");
    await press("Lamp in the hall");
    await reads("Last change seen", "Lamp in the kitchen is off");
    await caption(hydrated, hook, "After the move: it saw the lamp in the kitchen.");
  });

  test("createEnv tells the environment that the nearest provider sets", async ({ hydrated }) => {
    const hook = "createEnv";
    await focusOn(hydrated, sectionId, hook);
    const { reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Current environment", "default");
    await caption(hydrated, hook, "Before: the default environment.");
    await field("Run this part as a test does").check();
    await reads("Current environment", "test");
    await caption(hydrated, hook, "After the switch: the test environment.");
  });
});
