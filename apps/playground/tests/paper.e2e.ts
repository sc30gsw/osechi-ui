import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/PaperSection.tsx"));

const component = "Paper";

describe("Paper in a freshly hydrated page", () => {
  test("the surface gains a shadow, a border and square corners as each is switched on, the link inside keeps its own look, and the keyboard shows a ring on it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "paper", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "paper");
    const lookOf = (id: string) =>
      section.getByTestId(id).evaluate((element) => {
        const { boxShadow, borderTopWidth, borderTopLeftRadius, outlineStyle } =
          getComputedStyle(element);
        return { boxShadow, borderTopWidth, borderTopLeftRadius, outlineStyle };
      });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Shadow: before (off). The surface lies flat on the page.");
    const plain = await lookOf("paper-live");
    expect(plain.boxShadow).toBe("none");
    await toggle("Shadow");
    await caption(
      browser,
      component,
      "Shadow: after (on). A shadow lifts the surface, and not the link inside.",
    );
    expect((await lookOf("paper-live")).boxShadow).not.toBe("none");
    expect((await lookOf("paper-link")).boxShadow).toBe("none");

    await caption(browser, component, "Border: before (off). No line around the surface.");
    expect(plain.borderTopWidth).toBe("0px");
    await toggle("Border");
    await caption(browser, component, "Border: after (on). A thin line around the surface.");
    expect((await lookOf("paper-live")).borderTopWidth).toBe("1px");

    await caption(browser, component, "Square corners: before (off). The corners are round.");
    expect(plain.borderTopLeftRadius).not.toBe("0px");
    await toggle("Square corners");
    await caption(
      browser,
      component,
      "Square corners: after (on). The corners are square, and the link's stay round.",
    );
    expect((await lookOf("paper-live")).borderTopLeftRadius).toBe("0px");
    expect((await lookOf("paper-link")).borderTopLeftRadius).toBe(plain.borderTopLeftRadius);

    await caption(browser, component, "Focus: before. The link inside shows no ring.");
    expect((await lookOf("paper-link")).outlineStyle).toBe("none");
    await section.getByRole("button", { name: "Shadow", exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await caption(browser, component, "Focus: after Shift+Tab. A ring shows on the link.");
    expect((await lookOf("paper-link")).outlineStyle).toBe("solid");
  });

  test("a Paper that is a link turns grey under the mouse and shrinks while it is pressed, and the Paper around it does neither", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "paper", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "paper");
    const read = async (id: string) => ({
      color: await section
        .getByTestId(id)
        .evaluate((element) => getComputedStyle(element).backgroundColor),
      width: (await sizeOf(section.getByTestId(id))).width,
    });
    const [link, around] = [await read("paper-link"), await read("paper-live")];

    await caption(browser, component, "Hover: before. The link has the colour of the surface.");
    await section.getByTestId("paper-link").hover();
    await caption(browser, component, "Hover: after. The link is grey, the surface is not.");
    await expect.poll(async () => (await read("paper-link")).color).not.toBe(link.color);

    await page.mouse.down();
    await caption(browser, component, "Press: held down. The link is a little smaller.");
    await expect.poll(async () => (await read("paper-link")).width).toBeLessThan(link.width);
    expect(await read("paper-live")).toEqual(around);

    await page.mouse.up();
    await caption(browser, component, "Press: let go. The link has its size again.");
    await expect.poll(async () => (await read("paper-link")).width).toBe(link.width);
  });
});
