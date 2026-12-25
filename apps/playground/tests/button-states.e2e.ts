import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ButtonStatesSection.tsx"));

describe("Button states and Button.Group in a freshly hydrated page", () => {
  test("loading blocks onClick while keeping focus, data-disabled keeps focus, and onFocus/onBlur fire once per transition", async ({
    browser,
    screen,
  }) => {
    const toggle = screen.getByTestId("button-toggle-loading");
    const stateful = screen.getByTestId("button-stateful");
    const dataDisabled = screen.getByTestId("button-data-disabled");
    const clicks = screen.getByTestId("button-clicks");
    const focuses = screen.getByTestId("button-focuses");
    const blurs = screen.getByTestId("button-blurs");

    expect(await clicks.textContent()).toBe("0");

    await stateful.click();
    await expect.poll(() => clicks.textContent()).toBe("1");
    await expect.poll(() => focuses.textContent()).toBe("1");

    await toggle.click();
    await expect.poll(() => blurs.textContent()).toBe("1");
    await expect.poll(() => stateful.getAttribute("data-loading")).not.toBeNull();
    expect(await stateful.getAttribute("aria-disabled")).toBe("true");
    expect(await stateful.getAttribute("aria-busy")).toBe("true");

    await stateful.focus();
    await expect.poll(() => focuses.textContent()).toBe("2");
    await browser.keyboard.press("Enter");
    await browser.keyboard.press("Space");
    expect(await clicks.textContent()).toBe("1");

    await dataDisabled.focus();
    await expect.poll(() => blurs.textContent()).toBe("2");
    expect(await dataDisabled.getAttribute("data-disabled")).not.toBeNull();
    expect(await dataDisabled.getAttribute("disabled")).toBeNull();

    await toggle.click();
    await expect.poll(() => stateful.getAttribute("data-loading")).toBeNull();
  });

  test("Button.Group and Button.GroupSection render with role=group and horizontal orientation", async ({
    screen,
  }) => {
    const group = screen.getByRole("group", { name: "Counter actions" });
    expect(await group.getAttribute("data-orientation")).toBe("horizontal");
    expect(await group.textContent()).toContain("42");
  });
});
