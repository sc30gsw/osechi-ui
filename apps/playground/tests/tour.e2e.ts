import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Tour";
const test = base.extend(
  showsOnly("../src/sections/TourSection.tsx", "../src/sections/TourPartsSection.tsx"),
);

type Page = ReturnType<typeof playwrightPage>;

function inTheTour(page: Page, id = "tour") {
  const section = inSection(page, id);
  const portal = inSection(page, `${id}-portal`);
  const tooltip = portal.getByRole("dialog");
  return {
    section,
    portal,
    tooltip,
    toggle: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    start: () => section.getByRole("button", { name: "Start the tour", exact: true }).click(),
    press: (name: string) => tooltip.getByRole("button", { name, exact: true }).last().click(),
    title: () => tooltip.getByRole("heading").textContent(),
    isOver: () => expect.poll(() => tooltip.count()).toBe(0),
  };
}

const distanceBelow = (page: Page, target: string) =>
  page.evaluate((selector) => {
    const tooltip = document.querySelector("#tour-portal [role=dialog]");
    const about = document.querySelector(selector);
    if (tooltip === null || about === null) return undefined;
    return Math.round(tooltip.getBoundingClientRect().top - about.getBoundingClientRect().bottom);
  }, target);

const hasFocus = (page: Page, selector: string) =>
  page.evaluate((given) => document.activeElement?.matches(given) ?? false, selector);

describe("a Tour in a freshly hydrated page", () => {
  test("a tour shows each step beside its target, waits for a target that comes late and scrolls to one in a list", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tour", component);
    const page = playwrightPage(hydrated);
    const tour = inTheTour(page);

    await settled(page);
    await caption(browser, component, "押す前：案内はまだ出ていない。", {
      image: "steps",
      parts: [tour.section.locator("#tour-save")],
    });
    expect(await tour.tooltip.count()).toBe(0);
    await tour.start();
    await expect.poll(() => distanceBelow(page, "#tour-save")).toBe(12);
    await settled(page);
    await caption(
      browser,
      component,
      "押した後：「Save the page」のすぐ下に案内が出て、まわりが暗くなった。",
      { image: "steps", parts: [tour.section.locator("#tour-save"), tour.tooltip] },
    );
    expect(await tour.title()).toBe("Save the page");
    await expect.poll(() => hasFocus(page, "#tour-portal [role=dialog]")).toBe(true);

    await tour.press("Next");
    expect(await tour.title()).toBe("Read the report");
    expect(await tour.tooltip.getAttribute("data-centered")).toBe("");
    await settled(page);
    await caption(browser, component, "次へ進んだ後：指す場所がまだないので、案内は画面の中央。", {
      image: "late-target",
      parts: [tour.tooltip],
    });
    await expect.poll(() => distanceBelow(page, "#tour-report")).toBe(12);
    await settled(page);
    await caption(browser, component, "指す場所が現れた後：案内がそのすぐ下へ動いた。", {
      image: "late-target",
      parts: [tour.tooltip],
    });

    await tour.press("Next");
    const list = tour.section.getByTestId("tour-list");
    await expect.poll(() => list.evaluate((box) => box.scrollTop)).toBeGreaterThan(50);
    await settled(page);
    await caption(browser, component, "次へ進んだ後：一覧が、案内が指す行まで動いた。", {
      image: "late-target",
      parts: [tour.tooltip],
    });
    expect(await tour.title()).toBe("Look back");

    await tour.press("Close");
    await tour.isOver();
    await expect.poll(() => hasFocus(page, "button")).toBe(true);
    await settled(page);
    await caption(browser, component, "閉じた後：暗さが消えて、始めたボタンに戻った。");
  });

  test("the arrow keys move the tour, Tab stays in it and Escape ends it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tour", component);
    const page = playwrightPage(hydrated);
    const tour = inTheTour(page);

    await tour.start();
    await expect.poll(() => hasFocus(page, "#tour-portal [role=dialog]")).toBe(true);
    await settled(page);
    await caption(browser, component, "右矢印を押す前：1つ目の案内。", {
      image: "arrow-keys",
      parts: [tour.tooltip],
    });
    await page.keyboard.press("ArrowRight");
    await expect.poll(tour.title).toBe("Read the report");
    await settled(page);
    await caption(browser, component, "右矢印を押した後：2つ目の案内へ進んだ。", {
      image: "arrow-keys",
      parts: [tour.tooltip],
    });
    await page.keyboard.press("ArrowLeft");
    await expect.poll(tour.title).toBe("Save the page");
    await settled(page);
    await caption(browser, component, "左矢印を押した後：1つ目の案内へ戻った。", {
      image: "arrow-keys",
      parts: [tour.tooltip],
    });
    for (let press = 0; press < 5; press += 1) {
      await page.keyboard.press("Tab");
      expect(await hasFocus(page, "#tour-portal *")).toBe(true);
    }
    await settled(page);
    await caption(browser, component, "Tabを5回押した後：選んでいるボタンは案内の中にある。", {
      image: "tab-and-escape",
      parts: [tour.tooltip],
    });
    await page.keyboard.press("Escape");
    await tour.isOver();
    await settled(page);
    await caption(browser, component, "Escapeを押した後：案内が終わった。", {
      image: "tab-and-escape",
      parts: [tour.section.getByRole("button", { name: "Start the tour", exact: true })],
    });
  });

  test("the page behind takes a press only through the hole, and a press beside it can end the tour", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tour", component);
    const page = playwrightPage(hydrated);
    const tour = inTheTour(page);
    const saves = () => tour.section.getByTestId("tour-saves").textContent();
    const pressAt = async (id: string) => {
      const box = await inSection(page, id).boundingBox();
      if (box === null) throw new Error(`${id} has no box.`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };

    await tour.start();
    await expect.poll(() => distanceBelow(page, "#tour-save")).toBe(12);
    await pressAt("tour-save");
    expect(await saves()).toBe("Saved 0 times");
    await settled(page);
    await caption(browser, component, "押した後：暗い膜が受け止め、保存は0回のまま。", {
      image: "through-the-hole",
      parts: [tour.section.locator("#tour-save"), tour.section.getByTestId("tour-saves")],
    });
    await tour.press("Skip");
    await tour.isOver();

    await tour.toggle("Use the target");
    await tour.start();
    await expect.poll(() => distanceBelow(page, "#tour-save")).toBe(12);
    await settled(page);
    await caption(browser, component, "「Use the target」を入れて、押す前：保存は0回。", {
      image: "through-the-hole",
      parts: [tour.section.locator("#tour-save"), tour.section.getByTestId("tour-saves")],
    });
    await pressAt("tour-save");
    await expect.poll(saves).toBe("Saved 1 times");
    await settled(page);
    await caption(browser, component, "押した後：穴を通ってボタンに届き、保存が1回になった。", {
      image: "through-the-hole",
      parts: [tour.section.locator("#tour-save"), tour.section.getByTestId("tour-saves")],
    });
    await tour.press("Skip");
    await tour.isOver();

    await tour.toggle("End by a press beside it");
    await tour.start();
    await expect.poll(() => distanceBelow(page, "#tour-save")).toBe(12);
    await settled(page);
    await caption(browser, component, "案内の外を押す前：案内が出ている。", {
      image: "press-beside",
      parts: [tour.tooltip],
    });
    await page.mouse.click(4, 300);
    await tour.isOver();
    await settled(page);
    await caption(browser, component, "案内の外を押した後：案内が終わった。", {
      image: "press-beside",
      parts: [tour.section.locator("#tour-save")],
    });
  });

  test("beacons wait at their targets, and each opens its step", async ({ browser, hydrated }) => {
    await focusOn(browser, "tour", component);
    const page = playwrightPage(hydrated);
    const tour = inTheTour(page);
    const beacon = (name: string) =>
      tour.portal.getByRole("button", { name: `Start tour: ${name}`, exact: true });

    await tour.toggle("Beacons");
    await tour.toggle("Own look");
    await tour.start();
    await beacon("Save the page").waitFor();
    expect(await tour.tooltip.count()).toBe(0);
    expect(await tour.portal.getByRole("button").count()).toBe(1);
    await settled(page);
    await caption(
      browser,
      component,
      "一覧を動かす前：一覧の下に隠れた場所には、印が出ていない。",
      { image: "beacons", parts: [tour.section.getByTestId("tour-list")] },
    );
    await tour.section
      .getByTestId("tour-list")
      .evaluate((list) => list.scrollTo(0, list.scrollHeight));
    await beacon("Look back").waitFor();
    await settled(page);
    await caption(
      browser,
      component,
      "一覧を動かした後：見えた場所に丸い印が出た。案内はまだ出ていない。",
      { image: "beacons", parts: [beacon("Look back")] },
    );
    await beacon("Look back").click();
    await expect.poll(tour.title).toBe("Look back");
    await settled(page);
    await caption(browser, component, "丸い印を押した後：その場所の案内が出た。", {
      image: "beacons",
      parts: [tour.tooltip],
    });
    await expect.poll(async () => (await sizeOf(tour.tooltip)).width).toBe(280);
    await page.keyboard.press("Escape");
    await tour.isOver();
  });

  test("a tour in a Modal lies over it, and Escape ends the tour before it closes the Modal", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tour", component, ["#tour-modal-portal", "#tour-settings-portal"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "tour");
    const modal = inSection(page, "tour-modal-portal").getByRole("dialog");
    const tooltip = inSection(page, "tour-settings-portal").getByRole("dialog");

    await section.getByRole("button", { name: "Open the settings", exact: true }).click();
    await modal.waitFor();
    await settled(page);
    await caption(browser, component, "押す前：設定の窓だけが開いている。", {
      image: "over-a-modal",
      parts: [modal],
    });
    await modal.getByRole("button", { name: "Explain the settings", exact: true }).click();
    await expect.poll(() => hasFocus(page, "#tour-settings-portal [role=dialog]")).toBe(true);
    await settled(page);
    await caption(browser, component, "押した後：設定の窓の上に案内が出た。", {
      image: "over-a-modal",
      parts: [modal, tooltip],
    });
    await page.keyboard.press("Escape");
    await expect.poll(() => tooltip.count()).toBe(0);
    expect(await modal.isVisible()).toBe(true);
    await settled(page);
    await caption(browser, component, "Escapeを1回押した後：案内だけが終わり、窓は残った。", {
      image: "over-a-modal",
      parts: [modal],
    });
    await page.keyboard.press("Escape");
    await expect.poll(() => modal.isVisible()).toBe(false);
    await settled(page);
    await caption(browser, component, "Escapeをもう1回押した後：窓も閉じた。");
  });

  test("the parts of a tour take a list of chapters of the app's own", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tour-parts", component);
    const page = playwrightPage(hydrated);
    const tour = inTheTour(page, "tour-parts");

    await settled(page);
    await caption(browser, component, "押す前：案内は隠れている。", {
      image: "own-parts",
      parts: [tour.section],
    });
    expect(await tour.tooltip.isVisible()).toBe(false);
    await tour.toggle("Show the welcome");
    await expect.poll(() => tour.tooltip.isVisible()).toBe(true);
    expect(await tour.title()).toBe("Welcome");
    await settled(page);
    await caption(browser, component, "押した後：章のボタンが付いた案内が出た。", {
      image: "own-parts",
      parts: [tour.tooltip],
    });
    await tour.press("Your dishes");
    await expect.poll(tour.title).toBe("Your dishes");
    expect(await tour.tooltip.getByText("3 of 3", { exact: true }).isVisible()).toBe(true);
    await settled(page);
    await caption(browser, component, "「Your dishes」を押した後：3つ目の章へ飛んだ。", {
      image: "own-parts",
      parts: [tour.tooltip],
    });
    await tour.press("Close");
    await expect.poll(() => tour.tooltip.isVisible()).toBe(false);
  });
});
