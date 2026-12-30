import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { broken, eveningPhoto, failedEarly, photo, spare } from "#/src/sections/image-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ImageSection.tsx")).extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(/^error: <img [^>]*src="data:image\/png;base64,broken"[^>]*> did not load$/);
  },
});

describe("Image in a freshly hydrated page", () => {
  test("a photo that fails gives way to the fallback, a new photo takes its place, and each prop changes how it is drawn", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "image", "Image");
    const section = inSection(playwrightPage(hydrated), "image");
    const image = section.getByTestId("image-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const failedLoads = () => section.locator("output").textContent();
    const shown = () =>
      image.evaluate((root) => {
        const style = getComputedStyle(root);
        return {
          src: root.getAttribute("src"),
          fallback: root.hasAttribute("data-fallback"),
          fit: style.objectFit,
          radius: style.borderTopLeftRadius,
        };
      });
    const becomes = (src: string, fallback: boolean) =>
      expect.poll(shown).toMatchObject({ src, fallback });

    await caption(browser, "Image", "Broken address: before (off). The photo shows a tea house.");
    await becomes(photo, false);
    await expect.poll(failedLoads).toBe("0");
    await toggle("Fallback");
    await becomes(photo, false);
    await toggle("Broken address");
    await becomes(spare, true);
    await caption(
      browser,
      "Image",
      "Broken address: after (on). The photo failed, so the grey fallback is shown.",
    );
    await expect.poll(failedLoads).toBe("1");

    await caption(browser, "Image", "Fallback: before (on). The grey picture stands in.");
    await toggle("Fallback");
    await becomes(broken, false);
    await caption(
      browser,
      "Image",
      "Fallback: after (off). The browser's broken image and the alt text show.",
    );
    await expect.poll(failedLoads).toBe("2");
    await toggle("Fallback");
    await becomes(spare, true);

    await caption(browser, "Image", "Evening photo: before (off). The fallback is still shown.");
    await toggle("Broken address");
    await toggle("Evening photo");
    await becomes(eveningPhoto, false);
    await caption(
      browser,
      "Image",
      "Evening photo: after (on). A new address is tried, and its photo replaces the fallback.",
    );

    await caption(browser, "Image", "No address: before (off). The evening photo is shown.");
    await toggle("No address");
    await becomes(spare, true);
    await caption(browser, "Image", "No address: after (on). The fallback is shown at once.");
    await toggle("No address");
    await becomes(eveningPhoto, false);

    await caption(browser, "Image", "Contain: before (off). The photo fills the box and is cut.");
    expect((await shown()).fit).toBe("cover");
    await toggle("Contain");
    await caption(browser, "Image", "Contain: after (on). The whole photo fits inside the box.");
    expect((await shown()).fit).toBe("contain");
    await toggle("Contain");

    await caption(browser, "Image", "Rounded: before (off). The corners are square.");
    expect((await shown()).radius).toBe("0px");
    await toggle("Rounded");
    await caption(browser, "Image", "Rounded: after (on). The corners are round.");
    expect((await shown()).radius).toBe("12px");
  });

  test("an image that failed before the page was hydrated shows its fallback", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const path = withParameter(pagePath, failedEarly);
    const markup = await (await fetch(playgroundUrl(app, path))).text();
    const served = markup
      .match(/<img[^>]*>/g)
      ?.find((tag) => tag.includes(`data-testid="${failedEarly}"`));
    expect(served).toContain(`src="${broken}"`);
    expect(served).not.toContain("data-fallback");

    await openHydrated(app, browser, path);
    await focusOn(browser, "image", "Image");
    const image = inSection(playwrightPage(hydrated), "image").getByTestId(failedEarly);
    await expect
      .poll(() =>
        image.evaluate((root: HTMLImageElement) => ({
          src: root.getAttribute("src"),
          fallback: root.hasAttribute("data-fallback"),
          width: root.naturalWidth,
        })),
      )
      .toEqual({ src: spare, fallback: true, width: 320 });
    await caption(
      browser,
      "Image",
      "The server sent a broken address, and the lower image shows its fallback after hydration.",
    );
  });
});
