import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/InputSection.tsx"));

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
    expect(await wrapper.textContent()).not.toContain("Looks good");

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

  test("InputBase labels and describes its input, and Input.ClearButton takes the Input's size and clears it", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const nickname = page.getByRole("textbox", { name: "Nickname" });
    await nickname.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const id = (await nickname.getAttribute("id")) ?? "";
    expect(await nickname.getAttribute("aria-describedby")).toBe(`${id}-description`);

    const search = inSection(page, "input").getByRole("textbox", { name: "Search" });
    const clear = page.getByRole("button", { name: "Clear search" });
    expect(await search.inputValue()).toBe("tea");
    expect(await clear.getAttribute("data-size")).toBe("md");
    expect(await clear.getAttribute("data-variant")).toBe("transparent");
    await clear.click();
    await expect.poll(() => search.inputValue()).toBe("");
  });

  test("the first Input created under a wrapper holds its label, the other takes it when that one unmounts and keeps it when it mounts again", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const claim = page.getByTestId("input-claim");
    const work = page.getByTestId("work-address");
    const home = page.getByTestId("home-address");
    const toggle = page.getByRole("checkbox", { name: "Use a work address" });
    await claim.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const labelFor = () => claim.locator("label").getAttribute("for");

    const workId = (await work.getAttribute("id")) ?? "";
    expect(workId).not.toBe("");
    expect(await labelFor()).toBe(workId);
    expect(await work.getAttribute("aria-describedby")).toBe(`${workId}-description`);
    expect(await home.getAttribute("id")).toBeNull();

    await toggle.uncheck();
    await expect.poll(() => work.count()).toBe(0);
    await expect.poll(() => home.getAttribute("id")).toBe(workId);
    expect(await labelFor()).toBe(workId);
    expect(await home.getAttribute("aria-describedby")).toBe(`${workId}-description`);

    await toggle.check();
    await expect.poll(() => work.count()).toBe(1);
    expect(await home.getAttribute("id")).toBe(workId);
    expect(await work.getAttribute("id")).toBeNull();
    expect(await work.getAttribute("aria-describedby")).toBeNull();
  });
});
