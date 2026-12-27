import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  pinDetailsNames,
  pinDetailsSectionId,
  type pinDetailsSettings,
} from "#/src/sections/pin-input-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/PinInputDetailsSection.tsx"));

const component = "PinInput";

describe("the details of a pin input of the playground", () => {
  test("a code asked for takes the focus in its first cell, belongs to a form beside it, and takes each setting of its cells", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, pinDetailsSectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: (typeof pinDetailsSettings)[number]) => button(name).click();
    const group = section.getByRole("group", { name: pinDetailsNames.group, exact: true });
    const cells = group.getByLabel(pinDetailsNames.cell, { exact: true });
    const each = (attribute: string) =>
      cells.evaluateAll(
        (inputs, name) => [...new Set(inputs.map((input) => input.getAttribute(name)))],
        attribute,
      );
    const focused = () =>
      cells.evaluateAll((inputs) =>
        inputs.findIndex((input) => input === input.ownerDocument.activeElement),
      );

    expect(await group.count()).toBe(0);
    await caption(browser, component, "Before: no code was asked for.");
    await button(pinDetailsNames.ask).click();
    await expect.poll(() => cells.count()).toBe(4);
    await expect.poll(focused).toBe(0);
    await caption(browser, component, "Asked: four cells, and the first has the focus.");

    expect(await each("placeholder")).toEqual([""]);
    await flip("Show a dash in each cell");
    await expect.poll(() => each("placeholder")).toEqual(["-"]);
    await caption(browser, component, "Placeholder: a dash stands in each empty cell.");

    const corner = () => styleOf(cells.first(), "border-top-left-radius");
    expect(await corner()).not.toBe("0px");
    await flip("Square the cells");
    await expect.poll(corner).toBe("0px");
    await caption(browser, component, "Corners: the cells are square.");

    await button(pinDetailsNames.first).click();
    await expect.poll(focused).toBe(0);
    await page.keyboard.type("4711", { delay: 200 });
    expect(await section.locator(`#${pinDetailsNames.hidden}`).inputValue()).toBe("4711");
    expect(await section.locator("form").getByLabel(pinDetailsNames.cell).count()).toBe(0);
    await button(pinDetailsNames.send).click();
    await expect
      .poll(() => section.getByRole("status", { name: "Sent", exact: true }).textContent())
      .toBe("4711");
    await caption(browser, component, "Form: the code went with a form that stands beside it.");

    expect(await each("autocomplete")).toEqual(["off"]);
    await flip("Offer the code of a message");
    await expect.poll(() => each("autocomplete")).toEqual([pinDetailsNames.offered]);
    expect(await each("inputmode")).toEqual(["text"]);
    await flip("Show the telephone keys");
    await expect.poll(() => each("inputmode")).toEqual(["tel"]);
    expect(await each("type")).not.toContain("password");
    await caption(browser, component, "Type: before. The digits can be read.");
    await flip("Make the cells passwords");
    await expect.poll(() => each("type")).toEqual(["password"]);
    await caption(browser, component, "Type: after. The browser hides them.");
  });
});
