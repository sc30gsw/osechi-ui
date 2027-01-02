import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Stat";
const test = base.extend(showsOnly("../src/sections/StatSection.tsx"));

describe("numbers of a shop", () => {
  test("follows the orders, the settings and the end of a sale", async ({ browser, hydrated }) => {
    await focusOn(browser, "stat", component);
    const section = inSection(playwrightPage(hydrated), "stat");
    const orders = section.locator(".osechi-Stat-root").first();
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const number = () => orders.getByRole("img").getAttribute("aria-label");
    const diff = orders.locator(".osechi-Stat-diff");
    const sentiment = () => diff.getAttribute("data-sentiment");
    const rolled = () =>
      orders.evaluate(async (root) => {
        await Promise.all(root.getAnimations({ subtree: true }).map(({ finished }) => finished));
        return null;
      });
    const countdown = section.locator(".osechi-StatCountdown-value");
    const ended = () =>
      section.getByRole("status", { name: "Sales that ended", exact: true }).textContent();

    expect(await number()).toBe("985");
    expect(await diff.textContent()).toBe("0% no change");
    expect(await sentiment()).toBe("neutral");

    const more = { image: "more-orders", parts: [orders, button("25 more orders")] };
    await caption(browser, component, "押す前：注文は 985 で、増減はない。", more);
    await press("25 more orders");
    await expect.poll(number).toBe("1,010");
    expect(await diff.textContent()).toBe("+2.5% increase");
    expect(await sentiment()).toBe("positive");
    await rolled();
    await caption(browser, component, "押した後：1,010 に回り、増減が緑の +2.5% になった。", more);

    const fewer = { image: "fewer-orders", parts: [orders, button("50 orders fewer")] };
    await caption(browser, component, "押す前：増減は緑で、上を向いている。", fewer);
    await press("50 orders fewer");
    await expect.poll(number).toBe("960");
    expect(await sentiment()).toBe("negative");
    await rolled();
    await caption(browser, component, "押した後：960 に回り、増減が赤で下を向いた。", fewer);

    const less = { image: "less-is-better", parts: [orders, button("Less is better")] };
    await caption(browser, component, "押す前：減ったので、増減は赤。", less);
    await press("Less is better");
    await expect.poll(sentiment).toBe("positive");
    await caption(browser, component, "押した後：同じ増減が緑に変わった。", less);

    const loading = { image: "loading", parts: [orders, button("Loading")] };
    await caption(browser, component, "押す前：数字と増減が出ている。", loading);
    await press("Loading");
    await expect.poll(() => orders.getAttribute("aria-busy")).toBe("true");
    expect(await diff.count()).toBe(0);
    await caption(browser, component, "押した後：数字が灰色の帯に変わり、増減が消えた。", loading);
    await press("Loading");
    await expect.poll(number).toBe("960");

    expect(await countdown.textContent()).toBe("in00:00min");
    expect(await ended()).toBe("0");
    const sale = {
      image: "short-sale",
      parts: [
        countdown,
        section.getByRole("status", { name: "Sales that ended", exact: true }),
        button("Start a sale of 3 seconds"),
      ],
    };
    await caption(browser, component, "押す前：終わったセールは 0 回。", sale);
    await press("Start a sale of 3 seconds");
    await expect.poll(ended).toBe("1");
    expect(await countdown.textContent()).toBe("in00:00min");
    expect(
      Number(
        await section.getByRole("status", { name: "Ticks of the sale", exact: true }).textContent(),
      ),
    ).toBeGreaterThan(1);
    await caption(browser, component, "押した後：3 秒数えて止まり、終わりを 1 回知らせた。", sale);

    const large = { image: "large", parts: [orders, button("Large")] };
    await caption(browser, component, "押す前：文字とアイコンは小さい。", large);
    await press("Large");
    await expect
      .poll(() => countdown.evaluate((value) => getComputedStyle(value).fontSize))
      .toBe("44px");
    await rolled();
    await caption(browser, component, "押した後：文字とアイコンが大きくなった。", large);
  });
});
