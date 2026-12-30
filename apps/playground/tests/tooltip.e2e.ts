import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const name = "Tooltip";
const test = base.extend(showsOnly("../src/sections/TooltipSection.tsx"));
const portals = ["[data-osechi-shared-portal-node]", "#tooltip-portal", "#tooltip-beside-portal"];

describe("Tooltip in a freshly hydrated page", () => {
  test("the pointer and the keyboard focus show it, the pointer can rest on it, Escape hides it, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tooltip", name, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tooltip");
    const target = section.getByRole("button", { name: "Save the page", exact: true });
    const tooltip = inSection(page, "tooltip-portal").getByRole("tooltip");
    const toggle = (setting: string) =>
      section.getByRole("button", { name: setting, exact: true }).click();
    const away = () => section.getByRole("heading", { name, exact: true }).hover();
    const shows = () => tooltip.waitFor();
    const hides = () => tooltip.waitFor({ state: "hidden" });
    const boxes = async () => {
      const [on, panel] = await Promise.all([target.boundingBox(), tooltip.boundingBox()]);
      if (on === null || panel === null) throw new Error("The target or the tooltip has no box.");
      return { on, panel };
    };

    await away();
    await caption(browser, name, "Before: closed. The target says nothing of a tooltip.");
    expect(await target.getAttribute("aria-describedby")).toBe(null);

    await target.hover();
    await shows();
    await caption(browser, name, "The pointer is on the target: the tooltip is above it.");
    expect(await target.getAttribute("aria-describedby")).toBe("tooltip-save-tip");
    expect(await tooltip.getAttribute("role")).toBe("tooltip");
    const above = await boxes();
    expect(above.panel.y + above.panel.height).toBeLessThan(above.on.y);

    await tooltip.hover();
    await caption(browser, name, "The pointer moved onto the tooltip: it stays, to be read.");
    expect(await tooltip.isVisible()).toBe(true);

    await page.keyboard.press("Escape");
    await hides();
    await caption(browser, name, "After Escape: closed, with the pointer still.");

    await away();
    await target.press("Shift");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await shows();
    await caption(browser, name, "The Tab key reached the target: the tooltip shows at once.");
    await page.keyboard.press("Tab");
    await hides();

    await toggle("On the right");
    await toggle("With arrow");
    await target.hover();
    await shows();
    await caption(browser, name, "On the right, With arrow: after (on).");
    const beside = await boxes();
    expect(beside.panel.x).toBeGreaterThan(beside.on.x + beside.on.width);
    expect(await tooltip.locator(".osechi-Tooltip-arrow").count()).toBe(1);

    await toggle("In blue");
    await toggle("On several lines");
    await target.hover();
    await shows();
    await caption(browser, name, "In blue, On several lines: after (on).");
    await expect.poll(async () => Math.round((await boxes()).panel.width)).toBe(180);

    await toggle("Wait");
    await hides();
    await target.hover();
    expect(await tooltip.count()).toBe(0);
    await caption(browser, name, "Wait: after (on). It shows 500 ms after the pointer arrived.");
    await shows();
  });

  test("in a Tooltip.Group the first tooltip waits and the next one does not", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tooltip", name, portals);
    const page = playwrightPage(hydrated);
    const group = inSection(page, "tooltip").getByTestId("tooltip-group");
    const tip = (label: string) => group.getByRole("tooltip", { name: label, exact: true });
    await caption(browser, name, "Three buttons share one group. The first tooltip waits 400 ms.");
    await group.getByRole("button", { name: "Bold", exact: true }).hover();
    expect(await tip("Heavier letters").count()).toBe(0);
    await tip("Heavier letters").waitFor();
    await group.getByRole("button", { name: "Italic", exact: true }).hover();
    await tip("Slanted letters").waitFor({ timeout: 300 });
    await tip("Heavier letters").waitFor({ state: "hidden" });
    await caption(browser, name, "The next one shows at once, and only one is shown.");
  });

  test("a press shows and hides a tooltip that hears presses, on an element its selector names", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tooltip", name, portals);
    const card = inSection(playwrightPage(hydrated), "tooltip").getByTestId("tooltip-press");
    const target = card.getByRole("button", { name: "What is this?", exact: true });
    const tooltip = card.getByRole("tooltip");
    await target.hover();
    expect(await tooltip.count()).toBe(0);
    await target.click();
    await tooltip.waitFor();
    await caption(browser, name, "events.click: a press shows the tooltip.");
    await target.click();
    await tooltip.waitFor({ state: "hidden" });
    await caption(browser, name, "events.click: the next press hides it.");
  });

  test("a target that a function finds has its tooltip from the start, and Tooltip.Floating follows the pointer beside it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tooltip", name, portals);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "tooltip").getByTestId("tooltip-function");
    const target = card.getByRole("button", { name: "Two at once", exact: true });
    const tooltip = card.getByRole("tooltip");
    await target.scrollIntoViewIfNeeded();
    await tooltip.waitFor();
    expect(await target.getAttribute("aria-describedby")).toBe(await tooltip.getAttribute("id"));
    await caption(browser, name, "target is a function: the tooltip is shown from the start.");
    await target.hover();
    const floating = inSection(page, "tooltip-beside-portal").getByText("Beside the pointer", {
      exact: true,
    });
    const middle = async () => {
      const box = await target.boundingBox();
      return box === null ? Number.NaN : box.x + box.width / 2;
    };
    const left = async () => (await floating.boundingBox())?.x ?? 0;
    expect(await middle()).toBeGreaterThan(0);
    await expect.poll(left).toBeGreaterThan(await middle());
    await caption(browser, name, "Tooltip.Floating on the same button shows beside the pointer.");
  });

  test("Tooltip.Floating stays beside the pointer as it moves, and Escape hides it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tooltip", name, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tooltip");
    const area = section.getByTestId("tooltip-area");
    const tooltip = section.getByTestId("tooltip-floating");
    const leftOf = async () => {
      const box = await tooltip.boundingBox();
      if (box === null) throw new Error("The floating tooltip has no box.");
      return box.x;
    };
    await area.hover({ position: { x: 40, y: 30 } });
    await tooltip.waitFor();
    await caption(browser, name, "Tooltip.Floating: beside the pointer.");
    const first = await leftOf();
    await area.hover({ position: { x: 100, y: 30 } });
    await expect.poll(leftOf).toBe(first + 60);
    await caption(browser, name, "Tooltip.Floating: it moved 60 pixels with the pointer.");
    await page.keyboard.press("Escape");
    await tooltip.waitFor({ state: "hidden" });
    await caption(browser, name, "Tooltip.Floating: after Escape, hidden.");
  });
});
