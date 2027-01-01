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
    await caption(browser, name, "前：閉じている。ボタンは説明を指していない。");
    expect(await target.getAttribute("aria-describedby")).toBe(null);

    await target.hover();
    await shows();
    await caption(browser, name, "後：ポインターを置くと、上に説明が出た。");
    expect(await target.getAttribute("aria-describedby")).toBe("tooltip-save-tip");
    expect(await tooltip.getAttribute("role")).toBe("tooltip");
    const above = await boxes();
    expect(above.panel.y + above.panel.height).toBeLessThan(above.on.y);

    await tooltip.hover();
    await caption(browser, name, "ポインターを説明の上に移しても、消えずに読める。");
    expect(await tooltip.isVisible()).toBe(true);

    await page.keyboard.press("Escape");
    await hides();
    await caption(browser, name, "Escape を押した後：ポインターはそのままで、閉じた。");

    await away();
    await target.press("Shift");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await shows();
    await caption(browser, name, "Tab キーでボタンに移ると、すぐに説明が出た。");
    await page.keyboard.press("Tab");
    await hides();

    await toggle("On the right");
    await toggle("With arrow");
    await target.hover();
    await shows();
    await caption(
      browser,
      name,
      "On the right と With arrow をオンにした後：右に、矢印付きで出た。",
    );
    const beside = await boxes();
    expect(beside.panel.x).toBeGreaterThan(beside.on.x + beside.on.width);
    expect(await tooltip.locator(".osechi-Tooltip-arrow").count()).toBe(1);

    await toggle("In blue");
    await toggle("On several lines");
    await target.hover();
    await shows();
    await caption(
      browser,
      name,
      "In blue と On several lines をオンにした後：青く、幅 180px で折り返した。",
    );
    await expect.poll(async () => Math.round((await boxes()).panel.width)).toBe(180);

    await toggle("Wait");
    await hides();
    await target.hover();
    expect(await tooltip.count()).toBe(0);
    await caption(
      browser,
      name,
      "Wait をオンにした後：ポインターを置いてから 500 ミリ秒待って出る。",
    );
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
    await caption(
      browser,
      name,
      "前：3 つのボタンが 1 つの Tooltip.Group に入っている。最初の説明は 400 ミリ秒待つ。",
    );
    await group.getByRole("button", { name: "Bold", exact: true }).hover();
    expect(await tip("Heavier letters").count()).toBe(0);
    await tip("Heavier letters").waitFor();
    await group.getByRole("button", { name: "Italic", exact: true }).hover();
    await tip("Slanted letters").waitFor({ timeout: 300 });
    await tip("Heavier letters").waitFor({ state: "hidden" });
    await caption(browser, name, "後：次の説明はすぐに出て、出ているのは 1 つだけ。");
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
    await caption(browser, name, "events.click：1 回押した後、説明が出た。");
    await target.click();
    await tooltip.waitFor({ state: "hidden" });
    await caption(browser, name, "events.click：もう 1 回押した後、消えた。");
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
    await caption(browser, name, "前：target が関数でも、説明は最初から出ている。");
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
    await caption(browser, name, "後：同じボタンの Tooltip.Floating が、ポインターの横に出た。");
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
    await caption(browser, name, "前：Tooltip.Floating がポインターの横にある。");
    const first = await leftOf();
    await area.hover({ position: { x: 100, y: 30 } });
    await expect.poll(leftOf).toBe(first + 60);
    await caption(browser, name, "後：ポインターと一緒に 60px 動いた。");
    await page.keyboard.press("Escape");
    await tooltip.waitFor({ state: "hidden" });
    await caption(browser, name, "Escape を押した後：Tooltip.Floating が消えた。");
  });
});
