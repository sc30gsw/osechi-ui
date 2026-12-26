import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ListSection.tsx"));

const component = "List";

describe("List in a freshly hydrated page", () => {
  test("a list numbers its items, shows icons in place of its markers, and changes its space, its size and how far in the list inside it stands", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "list", component);
    const section = inSection(playwrightPage(hydrated), "list");
    const list = section.getByTestId("list-live");
    const styleOf = (id: string, property: string) =>
      section
        .getByTestId(id)
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const numbering = () =>
      list.evaluate((root) => [
        root.localName,
        root.getAttribute("start"),
        root.hasAttribute("reversed"),
      ]);
    const icons = () =>
      list.evaluate((root) =>
        [...root.children].map(
          (item) => item.querySelector(':scope > div > span > [aria-hidden="true"]')?.textContent,
        ),
      );
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(
      browser,
      component,
      "Numbered: before (off). A dot stands before each item, and a circle in the list inside.",
    );
    expect(await numbering()).toEqual(["ul", null, false]);
    expect(await styleOf("list-live", "list-style-type")).toBe("disc");
    expect(await styleOf("list-inner", "list-style-type")).toBe("circle");
    await toggle("Numbered");
    await caption(browser, component, "Numbered: after (on). The three items are numbered 1 to 3.");
    expect(await numbering()).toEqual(["ol", null, false]);
    expect(await styleOf("list-live", "list-style-type")).toBe("decimal");

    await toggle("From five");
    await caption(browser, component, "From five: after (on). The numbers go from 5 to 7.");
    expect(await numbering()).toEqual(["ol", "5", false]);
    await toggle("Count down");
    await caption(
      browser,
      component,
      "Count down: after (on). The numbers go from 5 down to 3, and the items stay.",
    );
    expect(await numbering()).toEqual(["ol", "5", true]);
    await toggle("Roman");
    await caption(browser, component, "Roman: after (on). The numbers are Roman: v, iv, iii.");
    expect(await styleOf("list-first", "list-style-type")).toBe("lower-roman");
    for (const name of ["Roman", "Count down", "From five", "Numbered"]) await toggle(name);

    await caption(browser, component, "Icons: before (off). Each item has its dot.");
    expect(await icons()).toEqual([undefined, undefined, undefined]);
    await toggle("Icons");
    await caption(
      browser,
      component,
      "Icons: after (on). A green mark stands in place of each dot. The list inside keeps its circles.",
    );
    expect(await icons()).toEqual(["✓", "✓", "✓"]);
    expect(await styleOf("list-first", "list-style-type")).toBe("none");
    expect(await styleOf("list-live", "padding-left")).toBe("0px");
    await toggle("Own icon");
    await caption(
      browser,
      component,
      "Own icon: after (on). The last item shows its own brown mark.",
    );
    expect(await icons()).toEqual(["✓", "✓", "…"]);

    await caption(
      browser,
      component,
      "One line high: before (off). The items have the line height of their size.",
    );
    const ownLineHeight = await styleOf("list-first", "line-height");
    expect(ownLineHeight).not.toBe("16px");
    await toggle("One line high");
    await caption(
      browser,
      component,
      "One line high: after (on). Each line is as high as its letters.",
    );
    expect(await styleOf("list-first", "line-height")).toBe("16px");
    for (const name of ["One line high", "Own icon", "Icons"]) await toggle(name);

    await caption(browser, component, "Space: before (off). No space between the items.");
    expect(await styleOf("list-second", "margin-top")).toBe("0px");
    await toggle("Space");
    await caption(
      browser,
      component,
      "Space: after (on). 16 px between the items, and in the list inside too.",
    );
    expect(await styleOf("list-second", "margin-top")).toBe("16px");
    expect(await styleOf("list-first", "margin-top")).toBe("0px");

    await toggle("Large");
    await caption(
      browser,
      component,
      "Large: after (on). The text is larger, but for the list inside.",
    );
    expect(await styleOf("list-first", "font-size")).toBe("20px");
    expect(await styleOf("list-inner", "font-size")).toBe("16px");

    await caption(
      browser,
      component,
      "Further in: before (off). The list inside has room for its circles.",
    );
    const room = Number.parseFloat(await styleOf("list-inner", "padding-left"));
    expect(room).toBeGreaterThan(0);
    await toggle("Further in");
    await caption(
      browser,
      component,
      "Further in: after (on). The list inside stands 16 px further in.",
    );
    expect(await styleOf("list-inner", "padding-left")).toBe(`${room + 16}px`);
  });

  test("icons from the server stay in their items, and one changes when its item is done", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "list", component);
    const section = inSection(playwrightPage(hydrated), "list");
    const items = () =>
      section
        .getByTestId("list-served")
        .evaluate((root) => [...root.children].map((item) => item.textContent));
    await caption(
      browser,
      component,
      "Seeds sown: before (off). In the second list, one item is done, one waits and one is next.",
    );
    expect(await items()).toEqual([
      "✓Fill the tray with soil",
      "…Sow the seeds",
      "→Water them twice a day",
    ]);
    await section.getByRole("button", { name: "Seeds sown", exact: true }).click();
    await caption(
      browser,
      component,
      "Seeds sown: after (on). The second item gives no icon of its own now, so it shows the list's green mark.",
    );
    await expect
      .poll(items)
      .toEqual(["✓Fill the tray with soil", "✓Sow the seeds", "→Water them twice a day"]);
  });
});
