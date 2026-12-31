import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PacedHooksSection.tsx"));

const sectionId = "paced-hooks";
const beforeTheWaitEnds = 500;

type Hydrated = Parameters<typeof playwrightPage>[0];

async function shown(hydrated: Hydrated, name: string) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, sectionId);
  const group = section.getByRole("group", { name, exact: true });
  await group.scrollIntoViewIfNeeded();
  return {
    group,
    wait: (milliseconds: number) => page.waitForTimeout(milliseconds),
    press: (button: string) => group.getByRole("button", { name: button, exact: true }).click(),
    type: async (field: string, text: string) => {
      const input = group.getByLabel(field, { exact: true });
      await input.press("End");
      await input.pressSequentially(text);
    },
    says: (output: string, text: string) =>
      expect.poll(() => group.getByTestId(`paced-${output}`).textContent()).toBe(text),
  };
}

describe("the debounced and throttled hooks on a freshly hydrated page", () => {
  test("createDebouncedCallback saves a draft once typing stops, at once with flush, and not at all after cancel", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDebouncedCallback";
    await focusOn(browser, sectionId, name);
    const { press, type, says, wait } = await shown(hydrated, name);

    await caption(browser, name, "Before: nothing is typed, and nothing is saved.");
    await type("Draft", "abc");
    await says("pending", "yes");
    await says("saved", "nothing");
    await caption(
      browser,
      name,
      "Right after typing abc: it waits, and nothing is saved.",
      beforeTheWaitEnds,
    );
    await says("saved", "abc");
    await says("pending", "no");
    await caption(browser, name, "Two seconds after the last key: abc is saved once.");
    await type("Draft", "d");
    await press("Save now");
    await says("saved", "abc, abcd");
    await caption(browser, name, "After typing d and pressing Save now: abcd is saved at once.");
    await type("Draft", "e");
    await press("Drop the change");
    await says("pending", "no");
    await caption(browser, name, "After typing e and dropping the change: nothing waits.", 0);
    await wait(2_500);
    await says("saved", "abc, abcd");
    await caption(browser, name, "Two seconds later: abcde was never saved.");
  });

  test("createDebouncedCallback saves the first key at once with leading, and the latest one while typing goes on with maxWait", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDebouncedCallback";
    await focusOn(browser, sectionId, name);
    const { group, type, says, wait } = await shown(hydrated, name);

    await group.getByLabel("leading", { exact: true }).check();
    await caption(browser, name, "Before: leading is on, and nothing is saved.");
    await type("Draft", "ab");
    await says("saved", "a");
    await caption(
      browser,
      name,
      "Right after typing ab: a is saved at once, and b waits to be dropped.",
      0,
    );
    await wait(2_500);
    await says("pending", "no");
    await says("saved", "a");
    await caption(browser, name, "Two seconds later: b was dropped.");

    await group.getByLabel("leading", { exact: true }).uncheck();
    await group.getByLabel("maxWait", { exact: true }).check();
    await caption(browser, name, "Now leading is off and maxWait is four seconds.");
    const typing = Array.from({ length: 12 }, (_, at) => "cdefghijklmn"[at] ?? "");
    for (const key of typing) {
      await type("Draft", key);
      await caption(
        browser,
        name,
        "A key every half second, so typing never stops for two seconds.",
        0,
      );
      await wait(500);
    }
    await expect
      .poll(() => group.getByTestId("paced-saved").textContent())
      .toMatch(/^a, abc[d-m]+(, abc[d-n]+)*$/);
    await caption(browser, name, "maxWait saved the draft while the keys kept coming.");
  });

  test("createDebouncedValue follows a field once typing stops, with leading from the first key, and at once with flush", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDebouncedValue";
    await focusOn(browser, sectionId, name);
    const { group, press, type, says } = await shown(hydrated, name);

    await type("Search", "tea");
    await says("typed", "tea");
    await says("searched", "nothing");
    await caption(
      browser,
      name,
      "Right after typing tea: the field says tea, and nothing is searched.",
      500,
    );
    await says("searched", "tea");
    await caption(browser, name, "Two seconds after the last key: tea is searched.");
    await type("Search", "s");
    await press("Search now");
    await says("searched", "teas");
    await caption(
      browser,
      name,
      "After typing s and pressing Search now: teas is searched at once.",
    );
    await group.getByLabel("leading", { exact: true }).check();
    await type("Search", "e!");
    await says("searched", "tease");
    await caption(
      browser,
      name,
      "With leading, right after typing e!: tease is searched at once.",
      500,
    );
    await says("searched", "tease!");
    await caption(browser, name, "Two seconds after the last key: tease! is searched.");
  });

  test("createDebouncedState takes the last value once its setter is left alone", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDebouncedState";
    await focusOn(browser, sectionId, name);
    const { type, says } = await shown(hydrated, name);

    await caption(browser, name, "Before: the value is nobody.");
    await type("Name", "Aya");
    await says("name", "nobody");
    await caption(
      browser,
      name,
      "Right after typing Aya: the value is still nobody.",
      beforeTheWaitEnds,
    );
    await says("name", "Aya");
    await caption(browser, name, "Two seconds after the last key: the value is Aya.");
  });

  test("createThrottledCallback reports the first press at once and the last one when the wait ends", async ({
    browser,
    hydrated,
  }) => {
    const name = "createThrottledCallback";
    await focusOn(browser, sectionId, name);
    const { press, says } = await shown(hydrated, name);

    await caption(browser, name, "Before: nothing is pressed.");
    for (const _ of [1, 2, 3]) await press("Report");
    await says("presses", "3");
    await says("reported", "1");
    await caption(
      browser,
      name,
      "Right after three presses: only press 1 is reported.",
      beforeTheWaitEnds,
    );
    await says("reported", "1, 3");
    await caption(
      browser,
      name,
      "Two seconds after press 1: press 3 is reported, and press 2 never is.",
    );
  });

  test("createThrottledValue follows the first change at once and the last one when the wait ends", async ({
    browser,
    hydrated,
  }) => {
    const name = "createThrottledValue";
    await focusOn(browser, sectionId, name);
    const { press, says } = await shown(hydrated, name);

    await caption(browser, name, "Before: the volume is 0.");
    for (const _ of [1, 2, 3]) await press("Louder");
    await says("volume", "30");
    await says("sent", "10");
    await caption(
      browser,
      name,
      "Right after three presses: the volume is 30, and 10 is sent.",
      beforeTheWaitEnds,
    );
    await says("sent", "30");
    await caption(browser, name, "Two seconds after the first press: 30 is sent.");
  });

  test("createThrottledState takes the first request at once and the last one when the wait ends", async ({
    browser,
    hydrated,
  }) => {
    const name = "createThrottledState";
    await focusOn(browser, sectionId, name);
    const { press, says } = await shown(hydrated, name);

    await caption(browser, name, "Before: the value is 0.");
    await press("Add 1");
    await press("Set to 100");
    await press("Add 1");
    await says("count", "1");
    await caption(
      browser,
      name,
      "After Add 1, Set to 100 and Add 1: the value is 1.",
      beforeTheWaitEnds,
    );
    await says("count", "2");
    await caption(
      browser,
      name,
      "Two seconds after the first press: only the last Add 1 took effect, on 1.",
    );
  });

  test("createDebouncedEffect runs once typing stops, and cleans up the run before it", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDebouncedEffect";
    await focusOn(browser, sectionId, name);
    const { type, says } = await shown(hydrated, name);

    await caption(browser, name, "Before: nothing is typed, and the effect opened nothing.");
    await type("Topic", "tea");
    await says("topics", "nothing");
    await caption(browser, name, "Right after typing tea: the effect waits.", beforeTheWaitEnds);
    await says("topics", "opened tea");
    await caption(browser, name, "Two seconds after the last key: the effect ran once, with tea.");
    await type("Topic", "s");
    await says("topics", "opened tea");
    await caption(browser, name, "Right after typing s: tea is still open.", beforeTheWaitEnds);
    await says("topics", "opened tea, closed tea, opened teas");
    await caption(browser, name, "Two seconds later: tea was closed, and then teas opened.");
  });

  test("createThrottledEffect runs at once, then for the last change when the wait ends, and cleans up the run before it", async ({
    browser,
    hydrated,
  }) => {
    const name = "createThrottledEffect";
    await focusOn(browser, sectionId, name);
    const { press, says, wait } = await shown(hydrated, name);

    await says("pages", "opened 1");
    await wait(2_500);
    await caption(browser, name, "Before: the effect ran at once, for page 1.");
    for (const _ of [1, 2, 3]) await press("Turn the page");
    await says("page", "4");
    await says("pages", "opened 1, closed 1, opened 2");
    await caption(
      browser,
      name,
      "Right after three presses: page 4 shows, and the effect ran for page 2 only.",
      beforeTheWaitEnds,
    );
    await says("pages", "opened 1, closed 1, opened 2, closed 2, opened 4");
    await caption(browser, name, "Two seconds after the first press: it ran for page 4.");
  });
});
