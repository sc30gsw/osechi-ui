import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { rangeSliderNames, rangeSliderSectionId } from "#/src/sections/range-slider-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/RangeSliderSection.tsx"));

const component = "RangeSlider";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, rangeSliderSectionId);
  const thumb = (name: string, at = 0) =>
    section.getByRole("slider", { name, exact: true }).nth(at);
  const textOf = (name: string) => () =>
    section.getByRole("status", { name, exact: true }).textContent();
  return {
    keys: page.keyboard,
    mouse: page.mouse,
    thumb,
    pairOf: (from: string, to: string) => async () =>
      Promise.all([thumb(from), thumb(to)].map((each) => each.getAttribute("aria-valuenow"))),
    middleOf: async (name: string) => {
      const box = await thumb(name).boundingBox();
      if (box === null) throw new Error(`${name} is not shown.`);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
    told: textOf(rangeSliderNames.told),
    searched: textOf(rangeSliderNames.searched),
    search: section.getByRole("button", { name: rangeSliderNames.search, exact: true }),
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
  };
};

const { cheapest, dearest, opens, closes, rooms } = rangeSliderNames;

describe("the range slider on a freshly hydrated page", () => {
  test("a drag moves its thumb, pushes the other one along, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { middleOf, mouse, pairOf, thumb, told } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);
    const still = { image: "drag", parts: [thumb(cheapest), thumb(dearest)] };

    await caption(browser, component, "ドラッグの前：4000 円から 12000 円まで。", still);
    const lower = await middleOf(cheapest);
    const upper = await middleOf(dearest);
    await mouse.move(lower.x, lower.y);
    await mouse.down();
    await mouse.move((lower.x + upper.x) / 2, lower.y, { steps: 6 });
    await expect.poll(prices).toEqual(["80", "120"]);
    await expect.poll(() => thumb(cheapest).textContent()).toBe("¥8000");
    expect(await told()).toBe("");
    await caption(
      browser,
      component,
      "ドラッグの途中：下のつまみは 8000 円。上のつまみは動かない。",
      still,
    );
    await mouse.move(upper.x, lower.y, { steps: 6 });
    await expect.poll(prices).toEqual(["120", "140"]);
    await caption(
      browser,
      component,
      "上のつまみまで引いた後：2000 円の間をあけて、一緒に押される。",
      still,
    );
    await mouse.up();
    await expect.poll(told).toBe("Chosen: ¥12000 to ¥14000");
    await caption(browser, component, "離した後：アプリは一度だけ知らされる。");
  });

  test("the keys move the thumb that has the focus, and Home and End stop at the other one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { keys, pairOf, thumb } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);
    const still = { image: "keys", parts: [thumb(cheapest), thumb(dearest)] };

    await thumb(cheapest).focus();
    await caption(browser, component, "押す前：下のつまみを選んでいて、4000 円。", still);
    await keys.press("ArrowRight");
    await expect.poll(prices).toEqual(["45", "120"]);
    await caption(browser, component, "→ を押した後：4500 円。", still);
    await keys.press("End");
    await expect.poll(prices).toEqual(["100", "120"]);
    await caption(
      browser,
      component,
      "End を押した後：上のつまみの 2000 円手前の 10000 円。",
      still,
    );
    await keys.press("Tab");
    await keys.press("PageUp");
    await expect.poll(prices).toEqual(["100", "140"]);
    await caption(
      browser,
      component,
      "Tab と PageUp を押した後：上のつまみが 14000 円になる。",
      still,
    );
  });

  test("the settings stop a thumb at the other one, fill the sides, and switch it off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { keys, middleOf, mouse, pairOf, thumb, toggle } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);
    const both = [thumb(cheapest), thumb(dearest)];
    const off = { image: "disabled", parts: both };
    const stops = { image: "push-on-overlap", parts: both };
    const filled = { image: "inverted", parts: both };
    const marked = { image: "restrict-to-marks", parts: [thumb(opens), thumb(closes)] };

    await toggle("pushOnOverlap").click();
    await caption(browser, component, "引く前：pushOnOverlap は無効で、4000 円。", stops);
    const lower = await middleOf(cheapest);
    const upper = await middleOf(dearest);
    await mouse.move(lower.x, lower.y);
    await mouse.down();
    await mouse.move(upper.x + 20, lower.y, { steps: 6 });
    await mouse.up();
    await expect.poll(prices).toEqual(["100", "120"]);
    await caption(
      browser,
      component,
      "上のつまみの先まで引いた後：2000 円手前で止まり、押さない。",
      stops,
    );

    await caption(browser, component, "inverted を入れる前：二つの間を塗る。", filled);
    await toggle("inverted").click();
    await caption(browser, component, "inverted を入れた後：二つの外側を塗る。", filled);
    await toggle("inverted").click();

    await toggle("disabled").click();
    await expect.poll(() => thumb(dearest).getAttribute("aria-disabled")).toBe("true");
    await caption(browser, component, "引く前：disabled で、12000 円。", off);
    const end = await middleOf(dearest);
    await mouse.move(end.x, end.y);
    await mouse.down();
    await mouse.move(end.x + 60, end.y, { steps: 4 });
    await mouse.up();
    expect(await prices()).toEqual(["100", "120"]);
    await caption(browser, component, "引いた後：12000 円のまま動かない。", off);

    const hours = pairOf(opens, closes);
    await thumb(opens).focus();
    await caption(browser, component, "押す前：restrictToMarks で、目盛りの上にある。", marked);
    await keys.press("ArrowRight");
    await expect.poll(hours).toEqual(["12", "15"]);
    await caption(
      browser,
      component,
      "→ を押した後：次の目盛りの正午へ移り、上のつまみも次の目盛りへ動く。",
      marked,
    );
  });

  test("the thin look keeps both values, and a drag moves one thumb", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { middleOf, mouse, pairOf, thumb, toggle } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);
    const look = { image: "look-pair", parts: [thumb(cheapest), thumb(dearest)] };

    await caption(
      browser,
      component,
      "切り替える前：太い見た目で、4000 円から 12000 円まで。",
      look,
    );
    await toggle(rangeSliderNames.thin).click();
    await expect
      .poll(async () => {
        const box = await thumb(cheapest).boundingBox();
        return box === null ? undefined : box.width / box.height;
      })
      .toBeCloseTo(1);
    expect(await prices()).toEqual(["40", "120"]);
    await caption(browser, component, "切り替えた後：細い線と丸いつまみで、値は同じ。", look);

    const lower = await middleOf(cheapest);
    const upper = await middleOf(dearest);
    await mouse.move(lower.x, lower.y);
    await mouse.down();
    await mouse.move((lower.x + upper.x) / 2, lower.y, { steps: 6 });
    await mouse.up();
    await expect.poll(prices).toEqual(["80", "120"]);
    await caption(browser, component, "引いた後：下のつまみだけが 8000 円へ動く。", look);
  });

  test("two thumbs on one value come apart either way, and the form gets both values", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { mouse, search, searched, thumb } = partsOf(playwrightPage(hydrated));
    const both = async () =>
      Promise.all([0, 1].map((at) => thumb(rooms, at).getAttribute("aria-valuenow")));

    await thumb(rooms, 1).scrollIntoViewIfNeeded();
    const shared = { image: "shared", parts: [thumb(rooms, 0), thumb(rooms, 1)] };
    const box = await thumb(rooms, 1).boundingBox();
    if (box === null) throw new Error("The rooms are not shown.");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await expect.poll(both).toEqual(["40", "40"]);
    await caption(browser, component, "引く前：二つとも同じ値にある。", shared);
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x + 145, y, { steps: 8 });
    await mouse.up();
    await expect.poll(both).toEqual(["40", "80"]);
    await caption(browser, component, "右へ引いた後：上のつまみだけが動く。", shared);
    await search.click();
    await expect.poll(searched).toBe('Searched: {"rooms_from":"2","rooms_to":"4"}');
    await caption(browser, component, "送った後：フォームには、scale をかける前の値が入る。");
  });
});
