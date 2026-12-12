import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { test } from "#/tests/support/e2e-playground.ts";

describe("CloseButton in a freshly hydrated page", () => {
  test("CloseButton renders subtle and transparent variants, handles click, and respects disabled", async ({
    screen,
  }) => {
    const closeBtn = screen.getByTestId("close-button-default");
    const transparentBtn = screen.getByTestId("close-button-transparent");
    const disabledBtn = screen.getByTestId("close-button-disabled");
    const count = screen.getByTestId("close-button-count");

    expect(await closeBtn.getAttribute("type")).toBe("button");
    expect(await closeBtn.getAttribute("data-variant")).toBe("subtle");
    expect(await count.textContent()).toBe("0");

    await closeBtn.click();
    await expect.poll(() => count.textContent()).toBe("1");

    expect(await transparentBtn.getAttribute("data-variant")).toBe("transparent");
    expect(await transparentBtn.getAttribute("data-size")).toBe("lg");

    expect(await disabledBtn.getAttribute("disabled")).not.toBeNull();
    expect(await disabledBtn.getAttribute("data-disabled")).not.toBeNull();
  });
});
