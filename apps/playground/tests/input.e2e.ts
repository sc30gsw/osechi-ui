import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";

describe("Input and its wrapper in a freshly hydrated page", () => {
  test("the wrapper labels and describes its Input, swaps the error for the success as the user types, and shows the asterisk", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page
      .getByRole("heading", { name: "Input", exact: true })
      .evaluate((node) => node.scrollIntoView({ block: "start" }));
    const wrapper = page.getByTestId("input-wrapper");
    const field = page.getByRole("textbox", { name: "Account name" });

    expect(await field.getAttribute("aria-invalid")).toBe("true");
    expect(await field.getAttribute("aria-required")).toBe("true");
    expect(await wrapper.textContent()).toContain("Enter a name");
    expect(await wrapper.textContent()).toContain("*");

    await field.fill("Ada");
    await expect.poll(() => field.getAttribute("aria-invalid")).toBeNull();
    await expect.poll(() => wrapper.textContent()).toContain("Looks good");
    const id = (await field.getAttribute("id")) ?? "";
    expect(await field.getAttribute("aria-describedby")).toBe(`${id}-success ${id}-description`);
  });

  test("a loading Input shows its loader in the right section, and a placeholder marks its error", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const loading = page.getByRole("textbox", { name: "Loading input" });
    await loading.evaluate((node) => node.scrollIntoView({ block: "center" }));

    expect(await loading.getAttribute("data-variant")).toBe("filled");
    expect(await loading.getAttribute("data-with-right-section")).not.toBeNull();
    expect(await page.getByTestId("input-placeholder").getAttribute("data-error")).not.toBeNull();
  });
});
