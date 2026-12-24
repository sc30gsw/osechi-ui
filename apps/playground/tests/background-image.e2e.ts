import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { clearSky, eveningSky } from "#/src/sections/background-image-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "BackgroundImage";

describe("BackgroundImage in a freshly hydrated page", () => {
  test("a new picture takes the place of the old one behind the same text, each prop changes how it is drawn, and the keyboard shows a ring on the link", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "background-image", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "background-image");
    const live = section.getByTestId("background-image-live");
    const link = section.getByTestId("background-image-link");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const look = () =>
      live.evaluate(async (root) => {
        const style = getComputedStyle(root);
        const picture = new Image();
        picture.src = JSON.parse(style.backgroundImage.slice("url(".length, -")".length));
        await picture.decode();
        return {
          picture: picture.src,
          size: style.backgroundSize,
          place: style.backgroundPosition,
          colour: style.backgroundColor,
          radius: style.borderTopLeftRadius,
        };
      });
    const ring = () => link.evaluate((root) => getComputedStyle(root).outlineStyle);
    const covered = { size: "cover", place: "50% 50%" };

    await caption(
      browser,
      component,
      "Evening photo: before (off). A tea house under a clear sky lies behind the text.",
    );
    expect(await look()).toEqual({
      ...covered,
      picture: new URL(clearSky).href,
      colour: "rgba(0, 0, 0, 0)",
      radius: "0px",
    });

    await caption(browser, component, "Colour beneath: before (off). The page shows in the sky.");
    await toggle("Colour beneath");
    await caption(
      browser,
      component,
      "Colour beneath: after (on). Light blue shows in the sky, and the picture still covers the box.",
    );
    expect(await look()).toMatchObject({ ...covered, colour: "rgb(197, 246, 250)" });

    await caption(browser, component, "Evening photo: before (off). The sky is light blue.");
    await toggle("Evening photo");
    await caption(
      browser,
      component,
      "Evening photo: after (on). The evening picture takes its place, behind the same text.",
    );
    expect(await look()).toMatchObject({ ...covered, picture: new URL(eveningSky).href });
    expect(await live.textContent()).toBe("The tea house is open.");

    await caption(browser, component, "Rounded: before (off). The corners are square.");
    await toggle("Rounded");
    await caption(browser, component, "Rounded: after (on). The corners are round.");
    expect((await look()).radius).toBe("12px");

    await caption(browser, component, "Focus: before. The picture that is a link shows no ring.");
    expect(await ring()).toBe("none");
    await section.getByRole("button", { name: "Evening photo", exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await caption(browser, component, "Focus: after Shift+Tab. A ring shows around the link.");
    expect(await ring()).toBe("solid");
  });
});
