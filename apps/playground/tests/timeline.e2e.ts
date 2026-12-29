import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Timeline";
const test = base.extend(showsOnly("../src/sections/TimelineSection.tsx"));

describe("the way of an order", () => {
  test("moves on with each step, takes a step in between, and follows each setting", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "timeline", component);
    const section = inSection(playwrightPage(hydrated), "timeline");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const list = section.getByRole("list", { name: "Order", exact: true });
    const marked = (attribute: string) =>
      list.evaluate(
        (root, name) =>
          [...root.querySelectorAll("[role=listitem]")]
            .filter((item) => item.hasAttribute(name))
            .map((item) => item.querySelector(".osechi-TimelineItem-itemTitle")?.textContent),
        attribute,
      );

    await expect.poll(() => marked("data-active")).toEqual(["Ordered"]);
    await expect.poll(() => marked("data-last")).toEqual(["Delivered"]);

    const next = { image: "next-step", parts: [list, button("Next step")] };
    await caption(browser, component, "押す前：色が付いた段階は「Ordered」だけ。", next);
    await press("Next step");
    await expect.poll(() => marked("data-active")).toEqual(["Ordered", "Packed"]);
    expect(await marked("data-line-active")).toEqual(["Ordered"]);
    expect(await marked("aria-current")).toEqual(["Packed"]);
    await caption(browser, component, "押した後：「Packed」と、そこまでの線に色が付いた。", next);

    const paid = { image: "pay-the-order", parts: [list, button("Pay the order")] };
    await caption(browser, component, "押す前：2 番目は「Packed」で、今の段階。", paid);
    await press("Pay the order");
    await expect.poll(() => marked("data-active")).toEqual(["Ordered", "Paid"]);
    expect(await marked("aria-current")).toEqual(["Paid"]);
    await caption(
      browser,
      component,
      "押した後：「Paid」が 2 番目に入り、今の段階になった。",
      paid,
    );

    const times = { image: "times", parts: [list, button("Times")] };
    await caption(browser, component, "押す前：線は左の端にある。", times);
    await press("Times");
    await expect.poll(() => section.getByText("9:05", { exact: true }).isVisible()).toBe(true);
    await caption(browser, component, "押した後：線が真ん中へ寄り、反対側に時刻が出た。", times);

    const sides = { image: "every-other-side", parts: [list, button("Every other side")] };
    await caption(browser, component, "押す前：文はどれも線の右にある。", sides);
    await press("Every other side");
    await expect.poll(() => marked("data-alternate")).toEqual(["Packed", "Delivered"]);
    await caption(
      browser,
      component,
      "押した後：「Packed」と「Delivered」の左右が入れ替わった。",
      sides,
    );

    const bullets = { image: "large-bullets", parts: [list, button("Large bullets")] };
    await caption(browser, component, "押す前：点は小さく、中は空。", bullets);
    await press("Large bullets");
    await expect
      .poll(() =>
        list.evaluate((root) => {
          const bullet = root.querySelector(".osechi-TimelineItem-itemBullet");
          return bullet === null ? "" : getComputedStyle(bullet).width;
        }),
      )
      .toBe("32px");
    await caption(browser, component, "押した後：点が大きくなり、星が入った。", bullets);

    const right = { image: "right", parts: [list, button("Right")] };
    await caption(browser, component, "押す前：「Ordered」の文は線の右、時刻は左にある。", right);
    await press("Right");
    await expect.poll(() => list.evaluate((root) => root.getAttribute("data-align"))).toBe("right");
    await caption(browser, component, "押した後：文と時刻の左右が入れ替わった。", right);

    const end = { image: "from-the-end", parts: [list, button("From the end")] };
    await caption(browser, component, "押す前：前の 2 つに色が付いている。", end);
    await press("From the end");
    await expect.poll(() => marked("data-active")).toEqual(["On its way", "Delivered"]);
    await caption(browser, component, "押した後：後ろの 2 つに色が付いた。", end);
  });
});
