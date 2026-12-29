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
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const list = section.getByRole("list", { name: "Order", exact: true });
    const marked = (attribute: string) =>
      list.evaluate(
        (root, name) =>
          [...root.querySelectorAll("[role=listitem]")]
            .filter((item) => item.hasAttribute(name))
            .map((item) => item.querySelector(".osechi-TimelineItem-itemTitle")?.textContent),
        attribute,
      );

    await caption(browser, component, "Before: the order is made.");
    await expect.poll(() => marked("data-active")).toEqual(["Ordered"]);
    await expect.poll(() => marked("data-last")).toEqual(["Delivered"]);

    await press("Next step");
    await caption(browser, component, "After one step: Packed is reached, and the line to it.");
    await expect.poll(() => marked("data-active")).toEqual(["Ordered", "Packed"]);
    expect(await marked("data-line-active")).toEqual(["Ordered"]);
    expect(await marked("aria-current")).toEqual(["Packed"]);

    await press("Pay the order");
    await caption(browser, component, "A step in between: Paid takes the second place.");
    await expect.poll(() => marked("data-active")).toEqual(["Ordered", "Paid"]);
    expect(await marked("aria-current")).toEqual(["Paid"]);

    await press("Times");
    await caption(browser, component, "Times: after (on). The line moves to the middle.");
    await expect.poll(() => section.getByText("9:05", { exact: true }).isVisible()).toBe(true);

    await press("Every other side");
    await caption(browser, component, "Every other side: after (on). Two items change sides.");
    await expect.poll(() => marked("data-alternate")).toEqual(["Packed", "Delivered"]);

    await press("Large bullets");
    await caption(browser, component, "Large bullets: after (on). Each holds a star.");
    await expect
      .poll(() =>
        list.evaluate((root) => {
          const bullet = root.querySelector(".osechi-TimelineItem-itemBullet");
          return bullet === null ? "" : getComputedStyle(bullet).width;
        }),
      )
      .toBe("32px");

    await press("Right");
    await caption(browser, component, "Right: after (on). The line stands on the right.");
    await expect.poll(() => list.evaluate((root) => root.getAttribute("data-align"))).toBe("right");

    await press("From the end");
    await caption(browser, component, "From the end: after (on). The last two are reached.");
    await expect.poll(() => marked("data-active")).toEqual(["On its way", "Delivered"]);
  });
});
