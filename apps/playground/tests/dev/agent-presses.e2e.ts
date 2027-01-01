import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { ratingNames, ratingSectionId, ratingTexts } from "#/src/sections/rating-setups.ts";
import { asks, asksToPress } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(
  showsOnly(
    "../../src/sections/BurgerSection.tsx",
    "../../src/sections/PaginationSection.tsx",
    "../../src/sections/RatingSection.tsx",
    "../../src/sections/StepperSection.tsx",
  ),
);

describe("an agent on the development playground", () => {
  test("presses a Burger, which opens the menu", async ({ browser, hydrated }) => {
    const component = "Burger";
    await focusOn(browser, "burger", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "burger");
    const burger = section.getByRole("button", { name: "Site menu", exact: true });
    const menu = section.getByText("Home, Products and Contact", { exact: true });
    const still = { image: "agent-presses-burger", parts: [burger] };
    await caption(browser, component, "エージェントに頼む前：メニューは閉じている。", still);
    expect(await asksToPress(page, "Site menu")).toBe(true);
    await menu.waitFor();
    await settled(page);
    await caption(browser, component, "押すよう頼んだ後：メニューが開いた。", still);
  });

  test("goes back to the first step of a Stepper", async ({ browser, hydrated }) => {
    const component = "Stepper";
    await focusOn(browser, "stepper", component);
    const page = playwrightPage(hydrated);
    const parcel = inSection(page, "stepper").getByTestId("parcel");
    const first = parcel.getByRole("button", { name: /Packed/ });
    expect(await first.getAttribute("aria-current")).toBeNull();
    const still = { image: "agent-presses-step", parts: [parcel] };
    await caption(browser, component, "エージェントに頼む前：2 番目の段にいる。", still);
    expect(await asksToPress(page, "Packed")).toBe(true);
    expect(await first.getAttribute("aria-current")).toBe("step");
    await settled(page);
    await caption(browser, component, "1 番目の段を頼んだ後：そこへ戻った。", still);
  });

  test("turns a Pagination to a page, and is told that a page past the last one is none", async ({
    browser,
    hydrated,
  }) => {
    const component = "Pagination";
    await focusOn(browser, "pagination", component);
    const page = playwrightPage(hydrated);
    const label = "Search results";
    const pages = inSection(page, "pagination").getByRole("navigation", {
      name: label,
      exact: true,
    });
    const current = pages.locator('[aria-current="page"]');
    const turned = { image: "agent-turns-page", parts: [pages] };
    await caption(browser, component, "エージェントに頼む前：1 ページ目。", turned);
    expect(await asks(page, label, 12)).toEqual({ ok: true, value: "12" });
    expect(await current.textContent()).toBe("12");
    await settled(page);
    await caption(browser, component, "12 ページ目を頼んだ後：1 回でそこへ移った。", turned);

    const past = { image: "agent-page-past-last", parts: [pages] };
    await caption(browser, component, "全 20 ページで、21 を頼む前：12 ページ目。", past);
    expect(await asks(page, label, 21)).toEqual({ ok: false, value: "12" });
    expect(await current.textContent()).toBe("12");
    await caption(browser, component, "21 を頼んだ後：変わらず、失敗と伝わる。", past);
  });

  test("rates, and is told that a disabled Rating takes none", async ({ browser, hydrated }) => {
    const component = "Rating";
    await focusOn(browser, ratingSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, ratingSectionId);
    const tea = section.getByRole("radiogroup", { name: ratingNames.tea, exact: true });
    const asked = section.getByRole("status", { name: ratingTexts.asked, exact: true });
    const rated = { image: "agent-rates", parts: [tea, asked] };
    await caption(browser, component, "エージェントに頼む前：星 2 つ。", rated);
    expect(await asks(page, ratingNames.tea, 4)).toEqual({ ok: true, value: "4" });
    expect(await asked.textContent()).toBe("4");
    await settled(page);
    await caption(browser, component, "星 4 つを頼んだ後：付き、アプリに届いた。", rated);

    const locked = section.getByRole("radiogroup", { name: ratingNames.locked, exact: true });
    const off = { image: "agent-rates-disabled", parts: [locked] };
    await caption(browser, component, "使えない評価に 1 を頼む前：星 4 つ。", off);
    expect(await asks(page, ratingNames.locked, 1)).toEqual({ ok: false, value: "4" });
    await caption(browser, component, "頼んだ後：変わらず、失敗と伝わる。", off);
  });
});
