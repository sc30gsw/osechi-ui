import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/LoadingOverlaySection.tsx"));

describe("LoadingOverlay in a freshly hydrated page", () => {
  test("the overlay takes the presses of the form it covers while loading, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "loading-overlay", "LoadingOverlay");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "loading-overlay");
    const overlay = section.getByTestId("loading-overlay-live");
    const loader = overlay.locator(".osechi-LoadingOverlay-loader");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const coversTheField = () =>
      section.getByRole("textbox", { name: "Your name", exact: true }).evaluate((field) => {
        const { left, top, width, height } = field.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        return hit !== field;
      });

    await caption(browser, "LoadingOverlay", "Loading: before (off). The form takes presses.");
    expect(await overlay.isVisible()).toBe(false);
    expect(await coversTheField()).toBe(false);

    await toggle("Loading");
    await caption(
      browser,
      "LoadingOverlay",
      "Loading: after (on). A loader sits over the form, which takes no press.",
    );
    await loader.waitFor();
    expect(await overlay.getAttribute("role")).toBe("status");
    expect(await coversTheField()).toBe(true);

    await caption(browser, "LoadingOverlay", "Own label: before (off). A reader hears Loading.");
    expect(await overlay.textContent()).toBe("Loading");
    await toggle("Own label");
    await caption(
      browser,
      "LoadingOverlay",
      "Own label: after (on). A reader hears Saving your profile. Nothing looks different.",
    );
    expect(await overlay.textContent()).toBe("Saving your profile");
    await toggle("Own label");

    await caption(browser, "LoadingOverlay", "Dots loader: before (off). The loader is an oval.");
    expect(await loader.getAttribute("data-type")).toBe("oval");
    await toggle("Dots loader");
    await caption(browser, "LoadingOverlay", "Dots loader: after (on). The loader is three dots.");
    expect(await loader.getAttribute("data-type")).toBe("dots");

    await caption(
      browser,
      "LoadingOverlay",
      "Blur the form: before (off). The form behind is sharp.",
    );
    const filter = () =>
      overlay
        .locator(".osechi-Overlay-root")
        .evaluate((element) => getComputedStyle(element).backdropFilter);
    expect(await filter()).toBe("none");
    await toggle("Blur the form");
    await caption(
      browser,
      "LoadingOverlay",
      "Blur the form: after (on). The form behind is blurred.",
    );
    expect(await filter()).toBe("blur(2px)");

    await caption(browser, "LoadingOverlay", "Own content: before (off). The loader is drawn.");
    expect(await loader.locator("svg").count()).toBe(1);
    await toggle("Own content");
    await caption(
      browser,
      "LoadingOverlay",
      "Own content: after (on). A text takes the loader's place.",
    );
    expect(await loader.textContent()).toBe("Saving your profile");
    expect(await loader.locator("svg").count()).toBe(0);

    await caption(
      browser,
      "LoadingOverlay",
      "Fade slowly: before (off). The overlay leaves at once.",
    );
    await toggle("Loading");
    expect(await overlay.isVisible()).toBe(false);
    await toggle("Fade slowly");
    await toggle("Loading");
    await caption(
      browser,
      "LoadingOverlay",
      "Fade slowly: after (on). The overlay fades in and out.",
    );
    await toggle("Loading");
    expect(await overlay.isVisible()).toBe(true);
    await overlay.waitFor({ state: "hidden" });
    expect(await coversTheField()).toBe(false);
  });

  test("elements given to the loader and the overlay are created once by hydration and once more at a new show, and the ones on the page work", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "loading-overlay", "LoadingOverlay");
    const card = inSection(playwrightPage(hydrated), "loading-overlay").getByTestId(
      "loading-overlay-cancellable",
    );
    const cancel = card.getByRole("button", { name: "Cancel", exact: true });
    const note = card.getByText("One moment", { exact: true });
    const created = async () =>
      Promise.all([cancel, note].map((content) => content.getAttribute("data-created")));

    await caption(
      browser,
      "LoadingOverlay",
      "Before: the card opens covered. Cancel is an element of the app's own in loaderProps.",
    );
    expect(await created()).toEqual(["1", "1"]);

    await cancel.click();
    await caption(browser, "LoadingOverlay", "Cancel is pressed: the overlay leaves the card.");
    await expect.poll(() => cancel.count()).toBe(0);
    await expect.poll(() => note.count()).toBe(0);

    await card.getByRole("button", { name: "Open the profile", exact: true }).click();
    await caption(
      browser,
      "LoadingOverlay",
      "After: the card is covered again, with a new Cancel that works too.",
    );
    expect(await created()).toEqual(["2", "2"]);
    await cancel.click();
    await expect.poll(() => cancel.count()).toBe(0);
  });
});
