import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/SplitterSection.tsx"));

const name = "createSplitter";
const sectionId = "splitter";

function partsOf(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, sectionId);
  return {
    page,
    section,
    handle: section.getByRole("separator", { name: "Sidebar width", exact: true }),
    sizes: () => section.getByTestId("splitter-sizes").textContent(),
    drags: () => section.getByTestId("splitter-drags").textContent(),
    reach: () => section.getByTestId("splitter-reach").textContent(),
  };
}

type Handle = ReturnType<typeof partsOf>["handle"];

async function pressAndMove(page: Page, handle: Handle, by: number): Promise<void> {
  const box = await handle.boundingBox();
  if (box === null) throw new Error("the handle is not on the page");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: 20 });
}

const selectedText = (page: Page) => page.evaluate(() => String(getSelection()));

describe("the splitter on a freshly hydrated page", () => {
  test("a mouse drags the handle: the panes follow, no text is selected, and the drag ends at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const { page, handle, sizes, drags } = partsOf(hydrated);

    await expect.poll(sizes).toBe("30 and 70");
    await caption(browser, name, "Before: the sidebar has 30%. The handle is grey.");
    await pressAndMove(page, handle, 90);
    await expect.poll(sizes).toBe("45 and 55");
    await expect.poll(() => handle.getAttribute("data-active")).toBe("");
    expect(await selectedText(page)).toBe("");
    await caption(
      browser,
      name,
      "After the mouse drags the handle 90 px right: 45%, and the handle is orange.",
    );
    await page.mouse.up();
    await expect.poll(drags).toBe("1");
    await expect.poll(() => handle.getAttribute("data-active")).toBeNull();
    await page.mouse.move(0, 0);
    await expect.poll(sizes).toBe("45 and 55");
    await caption(
      browser,
      name,
      "After the release: the mouse moves away, and the sidebar stays at 45%.",
    );
  });

  test("a drag under the threshold collapses the sidebar, and a double click gives the default ratio", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const { page, section, handle, sizes } = partsOf(hydrated);

    await caption(browser, name, "Before: the sidebar has 30% and its min is 15%.");
    await pressAndMove(page, handle, -100);
    await expect.poll(sizes).toBe("15 and 85");
    await caption(browser, name, "After a drag 100 px left: the sidebar stops at its min, 15%.");
    await page.mouse.up();
    await pressAndMove(page, handle, -80);
    await page.mouse.up();
    await expect.poll(sizes).toBe("0 and 100");
    await caption(
      browser,
      name,
      "After a drag under the threshold of 8%: the sidebar is collapsed.",
    );
    await section
      .getByRole("button", { name: "Collapse or expand the sidebar", exact: true })
      .click();
    await expect.poll(sizes).toBe("15 and 85");
    await caption(browser, name, "The button opens it at the size it had, 15%.");
    await handle.dblclick();
    await expect.poll(sizes).toBe("30 and 70");
    await caption(
      browser,
      name,
      "A double click on the handle gives the default ratio, 30 and 70.",
    );
  });

  test("the keyboard moves, collapses and opens the sidebar, and a disabled handle does nothing", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const { page, section, handle, sizes } = partsOf(hydrated);

    await handle.focus();
    await caption(browser, name, "Before: the handle has focus, and the sidebar has 30%.");
    await page.keyboard.press("ArrowRight");
    await expect.poll(sizes).toBe("31 and 69");
    await page.keyboard.press("Shift+ArrowRight");
    await expect.poll(sizes).toBe("41 and 59");
    await caption(
      browser,
      name,
      "After the arrows: ArrowRight adds 1%, and Shift+ArrowRight adds 10%: 41%.",
    );
    await page.keyboard.press("End");
    await expect.poll(sizes).toBe("70 and 30");
    await page.keyboard.press("Home");
    await expect.poll(sizes).toBe("15 and 85");
    await caption(browser, name, "End goes to the max, 70%, and Home to the min, 15%.");
    await page.keyboard.press("Enter");
    await expect.poll(sizes).toBe("0 and 100");
    await caption(browser, name, "After Enter: it collapses the sidebar.");
    await page.keyboard.press("Enter");
    await expect.poll(sizes).toBe("15 and 85");
    await caption(browser, name, "Enter again opens it at 15%.");
    await section.getByLabel("Handle disabled", { exact: true }).check();
    await expect.poll(() => handle.getAttribute("tabindex")).toBe("-1");
    await pressAndMove(page, handle, 90);
    await page.mouse.up();
    await expect.poll(sizes).toBe("15 and 85");
    await caption(browser, name, "With the handle disabled, the same drag changes nothing.");
  });

  test("a sidebar in pixels keeps its width while the container narrows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const { page, section, handle, sizes, reach } = partsOf(hydrated);
    const widthOf = async (part: string) =>
      Math.round((await section.getByTestId(part).boundingBox())?.width ?? 0);

    await section.getByLabel("Sidebar in pixels", { exact: true }).check();
    await expect.poll(sizes).toBe("200px and 70");
    await expect.poll(() => handle.getAttribute("aria-valuenow")).toBe("200");
    expect([await widthOf("splitter-sidebar"), await widthOf("splitter-main")]).toEqual([200, 400]);
    await caption(browser, name, "Before: the sidebar is 200px wide, the rest 400px.");
    await section.getByLabel("Narrow container", { exact: true }).check();
    await expect.poll(() => widthOf("splitter-main")).toBe(200);
    expect(await widthOf("splitter-sidebar")).toBe(200);
    await expect.poll(reach).toBe("120 to 320");
    await caption(
      browser,
      name,
      "After the container narrows by 200px: the sidebar keeps 200px, and the handle goes to 320px, where the rest is at its min.",
    );
    await pressAndMove(page, handle, -50);
    await page.mouse.up();
    await expect.poll(sizes).toBe("150px and 63");
    await caption(browser, name, "After a drag 50 px left: 150px, still in pixels.");
    await section.getByLabel("Narrow container", { exact: true }).uncheck();
    await handle.focus();
    await page.keyboard.press("End");
    await expect.poll(sizes).toBe("400px and 33");
    await caption(browser, name, "In the wide container, End gives the sidebar its max, 400px.");
    await section.getByLabel("Narrow container", { exact: true }).check();
    await expect.poll(sizes).toBe("320px and 20");
    expect(await widthOf("splitter-main")).toBe(80);
    await caption(
      browser,
      name,
      "After the container narrows: the sidebar gives way to 320px, so the rest keeps its min.",
    );
  });

  test("on a right-to-left container the handle follows the pointer, and a press alone moves nothing", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const { page, section, handle, sizes, drags } = partsOf(hydrated);

    await section.getByLabel("Right to left", { exact: true }).check();
    await caption(browser, name, "Before: right to left, the sidebar has 30% on the right.");
    await pressAndMove(page, handle, -90);
    await page.mouse.up();
    await expect.poll(sizes).toBe("45 and 55");
    await expect.poll(drags).toBe("1");
    await caption(browser, name, "After a drag 90 px left: the sidebar grows to 45%.");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(sizes).toBe("46 and 54");
    await caption(browser, name, "After ArrowLeft: 46%.");
    await section
      .getByRole("button", { name: "Collapse or expand the sidebar", exact: true })
      .click();
    await expect.poll(sizes).toBe("0 and 100");
    await pressAndMove(page, handle, 0);
    await page.mouse.up();
    await expect.poll(sizes).toBe("0 and 100");
    await expect.poll(drags).toBe("1");
    await caption(browser, name, "A press alone on the handle leaves the sidebar collapsed.");
  });
});
