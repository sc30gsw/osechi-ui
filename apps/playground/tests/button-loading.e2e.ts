import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ButtonStatesSection.tsx"));

describe("a loading Button with sections in a freshly hydrated page", () => {
  test("loading hides the sections and the label behind one loader, and its end brings them back", async ({
    browser,
    hydrated,
  }) => {
    const component = "Button";
    await focusOn(browser, "button-states", component);
    const section = inSection(playwrightPage(hydrated), "button-states");
    const toggle = section.getByRole("button", { name: "Toggle loading", exact: true });
    const button = section.getByTestId("button-stateful");
    const inner = button.locator(".osechi-Button-inner");
    const opacity = () => inner.evaluate((node) => getComputedStyle(node).opacity);
    const still = { image: "loading-hides-sections", parts: [button] };

    expect(await opacity()).toBe("1");
    await caption(browser, component, "押す前：左の L、文字、右の R が見える。", still);
    await toggle.click();
    await expect.poll(opacity).toBe("0");
    await expect.poll(() => button.locator(".osechi-Button-loader").count()).toBe(1);
    await caption(browser, component, "読み込み中：ローダーだけが中央に見える。", still);
    await toggle.click();
    await expect.poll(opacity).toBe("1");
    await expect.poll(() => button.locator(".osechi-Button-loader").count()).toBe(0);
    await caption(browser, component, "終わった後：L、文字、R が元に戻った。", still);
  });
});
