import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  type accordionCommands,
  accordionOutsideId,
  accordionOutsideItems,
} from "#/src/sections/accordion-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { moving } from "#/tests/support/moving.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AccordionOutsideSection.tsx"));

describe("an accordion of the playground that buttons outside it open and close", () => {
  test("each button opens or closes the items, and a press on an item tells the app too", async ({
    browser,
    hydrated,
  }) => {
    const component = "createAccordion";
    await focusOn(browser, accordionOutsideId, component);
    const section = inSection(playwrightPage(hydrated), accordionOutsideId);
    const command = (name: (typeof accordionCommands)[number]) =>
      section.getByRole("button", { name, exact: true });
    const control = (name: (typeof accordionOutsideItems)[number]) =>
      section.getByRole("button", { name, exact: true });
    const told = section.getByRole("status");
    const open = async () => {
      const shown = await Promise.all(
        accordionOutsideItems.map((name) => control(name).getAttribute("aria-expanded")),
      );
      return accordionOutsideItems.filter((_, index) => shown[index] === "true");
    };
    const step = async (
      image: string,
      pressed: ReturnType<typeof command>,
      [before, after]: readonly [string, string],
      expected: readonly string[],
      changed = [control("Meals"), told],
    ) => {
      const shown = { image, parts: [pressed, ...changed] };
      await caption(browser, component, before, shown);
      await pressed.click();
      await expect.poll(open).toEqual(expected);
      expect(await told.textContent()).toBe(expected.join(", "));
      await expect.poll(() => moving(section)).toBe(false);
      await caption(browser, component, after, shown);
    };

    await expect.poll(open).toEqual(["Rooms"]);
    await step(
      "accordion-open-all",
      command("Open every item"),
      ["押す前：Rooms だけが開いている。", "「Open every item」を押した後：3 つとも開いた。"],
      ["Rooms", "Meals", "Trains"],
    );
    await step(
      "accordion-toggle",
      command("Toggle Meals"),
      ["押す前：Meals は開いている。", "「Toggle Meals」を押した後：Meals だけが閉じた。"],
      ["Rooms", "Trains"],
    );
    await step(
      "accordion-close-all",
      command("Close every item"),
      ["押す前：Rooms と Trains が開いている。", "「Close every item」を押した後：全部閉じた。"],
      [],
    );
    await step(
      "accordion-press-item",
      control("Meals"),
      ["押す前：全部閉じている。", "項目の Meals を押した後：Meals が開き、下の文字も変わった。"],
      ["Meals"],
      [told],
    );
  });
});
