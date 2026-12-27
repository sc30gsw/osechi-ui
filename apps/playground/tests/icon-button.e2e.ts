import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf, toHundredths } from "#/tests/support/size-of.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/IconButtonSection.tsx"));

const sectionId = "icon-button";
const component = "IconButton";

describe("IconButton in a freshly hydrated page", () => {
  test("a click on an enabled IconButton counts, and a click on a disabled one does not", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const likes = section.getByRole("status", { name: "Likes", exact: true });

    await caption(browser, component, "Before: the first button is enabled. The count reads 0.");
    expect(await likes.textContent()).toBe("0");
    await section.getByRole("button", { name: "Like", exact: true }).click();
    await expect.poll(() => likes.textContent()).toBe("1");
    await caption(browser, component, "After: one click on the first button. The count reads 1.");

    const disabled = section.getByRole("button", { name: "Like, disabled", exact: true });
    expect(await disabled.isDisabled()).toBe(true);
    await disabled.click({ force: true });
    await caption(browser, component, "One click on the disabled button. The count stays 1.");
    expect(await likes.textContent()).toBe("1");
  });

  test("a loading IconButton shows its loader over its icon, keeps its size and its focus, and calls no onClick", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const like = section.getByRole("button", { name: "Like", exact: true });
    const likes = section.getByRole("status", { name: "Likes", exact: true });
    const toggle = section.getByRole("button", { name: "Toggle loading", exact: true });
    const before = await sizeOf(like);

    await caption(browser, component, "Before: the first button shows its icon.");
    await toggle.click();
    await expect.poll(() => like.locator(".osechi-IconButton-loader").count()).toBe(1);
    await caption(browser, component, "After: loading. The loader is where the icon was.");

    expect(await like.getAttribute("aria-busy")).toBe("true");
    expect(await like.getAttribute("aria-disabled")).toBe("true");
    expect(await sizeOf(like)).toEqual(before);
    await like.focus();
    await like.press("Enter");
    expect(await like.evaluate((button) => button === document.activeElement)).toBe(true);
    expect(await likes.textContent()).toBe("0");
    await caption(browser, component, "Enter on the loading button: the count stays 0.");

    await toggle.click();
    await expect.poll(() => like.locator(".osechi-IconButton-loader").count()).toBe(0);
    await like.press("Enter");
    await expect.poll(() => likes.textContent()).toBe("1");
    await caption(browser, component, "Loading ends. Enter on the same button: the count reads 1.");
  });

  test("each size is square and as high as the Input and the Button of that size", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const expected = { xs: 32, sm: 36, md: 40, lg: 44, xl: 52 };

    for (const [size, height] of Object.entries(expected)) {
      const row = section.getByRole("group", { name: `Size ${size}`, exact: true });
      const input = await sizeOf(row.getByRole("textbox"));
      const button = await sizeOf(row.getByRole("button", { name: size, exact: true }));
      expect([input.height, button.height], size).toEqual([height, height]);
      for (const name of [`Like in input-${size}`, `Like in ${size}`]) {
        const square = await sizeOf(row.getByRole("button", { name, exact: true }));
        expect(square, name).toEqual({ width: height, height });
      }
    }
    await caption(
      browser,
      component,
      "One row for each size: an Input, an IconButton with the input- key, one with the plain key, and a Button. All are equally high.",
    );
  });

  test("an IconButton.Group joins its buttons and its section, and a click on either side changes the section", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "IconButton.Group");
    const group = inSection(playwrightPage(hydrated), sectionId).getByRole("group", {
      name: "Guests",
      exact: true,
    });
    const boxes = await group
      .locator("> *")
      .evaluateAll((kids) => kids.map((kid) => kid.getBoundingClientRect().toJSON() as DOMRect));

    expect(boxes.map(({ height }) => toHundredths(height))).toEqual([36, 36, 36]);
    for (const [index, box] of boxes.slice(1).entries()) {
      expect((boxes[index]?.right ?? 0) - box.left).toBeCloseTo(1, 1);
    }
    await caption(browser, "IconButton.Group", "Before: the section between the buttons reads 2.");
    await group.getByRole("button", { name: "One guest more", exact: true }).click();
    await expect.poll(() => group.textContent()).toBe("3");
    await caption(browser, "IconButton.Group", "After: one click on the plus button. It reads 3.");
    await group.getByRole("button", { name: "One guest fewer", exact: true }).click();
    await group.getByRole("button", { name: "One guest fewer", exact: true }).click();
    await expect.poll(() => group.textContent()).toBe("1");
    await caption(browser, "IconButton.Group", "Two clicks on the minus button. It reads 1.");
  });
});
