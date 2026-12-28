import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TimerHooksSection.tsx"));

const sectionId = "timer-hooks";
const pastTheDelay = { timeout: 6_000 };

describe("the timer hooks on a freshly hydrated page", () => {
  test("createTimeout deletes the draft when the delay has passed, and Undo cancels it", async ({
    browser,
    hydrated,
  }) => {
    const name = "createTimeout";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const undoing = section.getByTestId("timer-hooks-undoing");
    const removed = section.getByTestId("timer-hooks-removed");
    const remove = section.getByRole("button", { name: "Delete the draft", exact: true });

    await caption(browser, name, "Before: nothing is being deleted, and nothing is deleted.");
    await remove.click();
    await expect.poll(() => undoing.textContent()).toBe("Draft");
    expect(await removed.textContent()).toBe("nothing");
    await section.getByRole("button", { name: "Undo", exact: true }).click();
    await expect.poll(() => undoing.textContent()).toBe("nothing");
    await caption(browser, name, "After Delete and Undo: the timeout is cancelled.");
    await remove.click();
    await expect.poll(() => removed.textContent(), pastTheDelay).toBe("Draft");
    expect(await undoing.textContent()).toBe("nothing");
    await caption(browser, name, "After Delete and 2.5 seconds: the draft is deleted.");
  });

  test("createInterval ticks while it is active, at the length chosen, and stops on Pause", async ({
    browser,
    hydrated,
  }) => {
    const name = "createInterval";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const ticks = section.getByTestId("timer-hooks-ticks");
    const count = async () => Number(await ticks.textContent());

    expect(await count()).toBe(0);
    await caption(browser, name, "Before: the stopwatch is stopped at 0.");
    await section.getByRole("button", { name: "Run", exact: true }).click();
    await expect.poll(count, pastTheDelay).toBeGreaterThan(0);
    await section.getByLabel("250 ms", { exact: true }).check();
    await caption(browser, name, "After Run: it ticks, now every 250 ms.");
    const before = await count();
    await expect.poll(count, pastTheDelay).toBeGreaterThan(before + 3);
    await section.getByRole("button", { name: "Pause", exact: true }).click();
    await section.getByRole("button", { name: "Run", exact: true }).waitFor();
    const paused = await count();
    await caption(browser, name, "After Pause: the count stays.");
    await page.waitForTimeout(1_000);
    expect(await count()).toBe(paused);
  });

  test("createIdle says Away after two seconds without input, and Here again on a key", async ({
    browser,
    hydrated,
  }) => {
    const name = "createIdle";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const status = inSection(page, sectionId).getByTestId("timer-hooks-idle");

    await page.keyboard.press("Shift");
    await expect.poll(() => status.textContent()).toBe("Here");
    await caption(browser, name, "Before: a key was just pressed, and the page says Here.");
    await expect.poll(() => status.textContent(), pastTheDelay).toBe("Away");
    await caption(browser, name, "After two seconds with no input: the page says Away.");
    await page.keyboard.press("Shift");
    await expect.poll(() => status.textContent()).toBe("Here");
    await caption(browser, name, "After a key: the page says Here again.");
  });
});
