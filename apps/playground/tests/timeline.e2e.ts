import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Timeline";
const test = base.extend(showsOnly("../src/sections/TimelineSection.tsx"));

const steps = [
  { title: "Ordered", time: "9:00" },
  { title: "Paid", time: "9:05" },
  { title: "Packed", time: "12:00" },
  { title: "On its way", time: "15:20" },
  { title: "Delivered", time: "17:30" },
] as const;

function everyTextOnThe(side: "left" | "right") {
  return steps.map(({ title, time }) =>
    side === "left" ? `${title} ● ${time}` : `${time} ● ${title}`,
  );
}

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
    const sides = () =>
      list.evaluate((root) =>
        [...root.querySelectorAll("[role=listitem]")].map((item) =>
          ["itemTitle", "itemBullet", "itemOpposite"]
            .flatMap((part) => [...item.querySelectorAll(`.osechi-TimelineItem-${part}`)])
            .map((element) => ({
              text: element.matches(".osechi-TimelineItem-itemBullet") ? "●" : element.textContent,
              left: element.getBoundingClientRect().left,
            }))
            .sort((one, other) => one.left - other.left)
            .map(({ text }) => text)
            .join(" "),
        ),
      );
    const bulletWidths = () =>
      list.evaluate((root) =>
        [...root.querySelectorAll(".osechi-TimelineItem-itemBullet")].map(
          (bullet) => getComputedStyle(bullet).width,
        ),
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
    await expect.poll(sides).toEqual(everyTextOnThe("right"));
    await caption(browser, component, "押した後：線が真ん中へ寄り、反対側に時刻が出た。", times);

    const other = { image: "every-other-side", parts: [list, button("Every other side")] };
    await caption(browser, component, "押す前：5 つの文は、どれも線の右にある。", other);
    await press("Every other side");
    await expect
      .poll(sides)
      .toEqual([
        "9:00 ● Ordered",
        "Paid ● 9:05",
        "12:00 ● Packed",
        "On its way ● 15:20",
        "17:30 ● Delivered",
      ]);
    await caption(
      browser,
      component,
      "押した後：2 番目と 4 番目だけ、文が左、時刻が右に変わった。",
      other,
    );
    await press("Every other side");
    await expect.poll(sides).toEqual(everyTextOnThe("right"));

    const right = { image: "right", parts: [list, button("Right")] };
    await caption(browser, component, "押す前：5 つとも、文が線の右、時刻が左にある。", right);
    await press("Right");
    await expect.poll(sides).toEqual(everyTextOnThe("left"));
    await caption(browser, component, "押した後：5 つとも、文が左、時刻が右に変わった。", right);
    await press("Right");
    await expect.poll(sides).toEqual(everyTextOnThe("right"));

    const bullets = { image: "large-bullets", parts: [list, button("Large bullets")] };
    await caption(browser, component, "押す前：点は小さく、中は空。", bullets);
    await press("Large bullets");
    await expect.poll(bulletWidths).toEqual(steps.map(() => "32px"));
    await caption(browser, component, "押した後：5 つの点が大きくなり、星が入った。", bullets);
    await press("Large bullets");
    await expect.poll(bulletWidths).toEqual(steps.map(() => "20px"));

    const end = { image: "from-the-end", parts: [list, button("From the end")] };
    await caption(browser, component, "押す前：前の 2 つに色が付いている。", end);
    await press("From the end");
    await expect.poll(() => marked("data-active")).toEqual(["On its way", "Delivered"]);
    await caption(browser, component, "押した後：後ろの 2 つに色が付いた。", end);
  });
});
