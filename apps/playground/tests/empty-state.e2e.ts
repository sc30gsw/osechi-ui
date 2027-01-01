import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "EmptyState";
const test = base.extend(showsOnly("../src/sections/EmptyStateSection.tsx"));

describe("a list with no orders", () => {
  test("follows each setting, and gives way to the first order", async ({ browser, hydrated }) => {
    await focusOn(browser, "empty-state", component);
    const section = inSection(playwrightPage(hydrated), "empty-state");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const card = section.locator('[class*="Card-root"]').first();
    const root = card.locator('[class*="EmptyState-root"]');
    const icon = card.locator('[class*="EmptyState-indicator"]');
    const styleOf = (element: typeof root, property: string) =>
      element.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);

    expect(await section.getByRole("heading", { level: 3 }).textContent()).toBe("No orders yet");

    const overridden = section.locator('[class*="Card-root"]').nth(1);
    await expect
      .poll(() => overridden.locator('[class*="EmptyState-indicator"]').allTextContents())
      .toEqual(["🍵"]);

    const onTheLeft = { image: "on-the-left", parts: [root, button("Icon on the left")] };
    await caption(browser, component, "押す前：絵が上、文字が下で、中央に並ぶ。", onTheLeft);
    await press("Icon on the left");
    await expect.poll(() => styleOf(root, "flex-direction")).toBe("row");
    await caption(browser, component, "押した後：絵が左、文字が右に並んだ。", onTheLeft);

    const greyBackground = { image: "grey-background", parts: [icon, button("Grey background")] };
    await caption(browser, component, "押す前：絵の後ろに背景は無い。", greyBackground);
    await press("Grey background");
    await expect.poll(() => styleOf(icon, "border-top-left-radius")).toBe("50%");
    await caption(browser, component, "押した後：絵の後ろに灰色の丸が付いた。", greyBackground);

    const tealBackground = { image: "teal-background", parts: [icon, button("Teal background")] };
    await caption(browser, component, "押す前：背景は灰色。", tealBackground);
    await press("Teal background");
    await expect.poll(() => root.getAttribute("data-variant")).toBe("light");
    await caption(browser, component, "押した後：絵と背景が青緑になった。", tealBackground);

    const large = { image: "large", parts: [root, button("Large")] };
    await caption(browser, component, "押す前：中くらいの大きさ。", large);
    await press("Large");
    await expect.poll(() => styleOf(icon, "font-size")).toBe("72px");
    await caption(browser, component, "押した後：絵、文字、間隔が大きくなった。", large);

    const firstOrder = { image: "first-order", parts: [card] };
    await caption(browser, component, "押す前：注文が無いので案内が出ている。", firstOrder);
    await press("Order sencha");
    await expect.poll(() => root.count()).toBe(0);
    expect(await card.textContent()).toBe("Sencha, two boxes");
    await caption(browser, component, "押した後：案内が消え、注文が出た。", firstOrder);
  });
});
