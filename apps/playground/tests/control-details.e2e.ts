import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  type controlDetails,
  controlDetailsSectionId,
  controlNames,
} from "#/src/sections/control-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ControlDetailsSection.tsx"));

describe("the details of the controls of the playground", () => {
  test("buttons, marks and pills take each setting of their looks", async ({
    browser,
    hydrated,
  }) => {
    const component = "Buttons, marks and pills";
    await focusOn(browser, controlDetailsSectionId, component);
    const section = inSection(playwrightPage(hydrated), controlDetailsSectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const pay = section.getByRole("button").filter({ hasText: controlNames.pay });
    const pills = section.getByRole("group", { name: controlNames.pills, exact: true });
    const pill = (name: string) => pills.locator(":scope > *").filter({ hasText: name });
    const flip = async (name: (typeof controlDetails)[number]) => {
      await button(name).click();
      await pay.evaluate((node) => node.scrollIntoView({ block: "start" }));
    };
    const startOf = async (part: Locator) => (await part.boundingBox())?.x ?? 0;
    const heightOf = async (part: Locator) => (await sizeOf(part)).height;

    const yen = pay.getByText("¥", { exact: true });
    const centred = await startOf(yen);
    await caption(
      browser,
      component,
      "Justify: before. The sign, the word and the arrow are together.",
    );
    await flip("Spread the button");
    await expect.poll(() => startOf(yen)).toBeLessThan(centred);
    await caption(browser, component, "Justify: after. They stand at both ends of the button.");

    const like = button(controlNames.like);
    const ring = await like.innerHTML();
    const sending = section.getByRole("button").filter({ hasText: controlNames.sending });
    const wide = await sending.innerHTML();
    await flip("Load with dots");
    await expect.poll(() => like.innerHTML()).not.toBe(ring);
    await expect.poll(() => sending.innerHTML()).not.toBe(wide);
    await caption(browser, component, "Loader: dots took the place of each ring.");

    const close = button(controlNames.close);
    expect(await close.getByText("♥", { exact: true }).count()).toBe(0);
    await flip("Draw a heart to close it");
    await expect.poll(() => close.getByText("♥", { exact: true }).count()).toBe(1);
    await caption(browser, component, "Icon: the close button shows a heart.");

    const cornered = [
      close,
      button(controlNames.bold),
      pill("One tier"),
      section.getByText("62 of 100 boxes are sold.", { exact: true }).locator(".."),
    ];
    const corners = () =>
      Promise.all(cornered.map((part) => styleOf(part, "border-top-left-radius")));
    expect(await corners()).not.toContain("0px");
    await flip("Square them");
    await expect.poll(corners).toEqual(["0px", "0px", "0px", "0px"]);
    await caption(browser, component, "Corners: four of them are square.");

    const swatch = section.getByRole("img", { name: controlNames.swatch, exact: true });
    const lines = () =>
      swatch.evaluate((node) =>
        [node, ...node.querySelectorAll("*")]
          .flatMap((each) => [null, "::before", "::after"].map((of) => getComputedStyle(each, of)))
          .map(({ boxShadow }) => boxShadow)
          .join(),
      );
    const unlined = await lines();
    await flip("Line the swatch");
    await expect.poll(lines).not.toBe(unlined);
    await caption(browser, component, "Swatch: a thin line shows where the white one ends.");

    const first = pill("One tier");
    expect(await first.getAttribute("data-disabled")).toBeNull();
    await flip("Turn the first pill off");
    await expect.poll(() => first.getAttribute("data-disabled")).not.toBeNull();
    const last = pill("Three tiers");
    const height = await heightOf(pill("Two tiers"));
    const kept = await heightOf(last);
    await flip("Enlarge the pills");
    await expect.poll(() => heightOf(pill("Two tiers"))).toBeGreaterThan(height);
    expect(await heightOf(last)).toBe(kept);
    await caption(browser, component, "Pills: two are larger, and the third keeps its own size.");
    const gap = async () =>
      (await startOf(last)) -
      (await startOf(pill("Two tiers"))) -
      ((await pill("Two tiers").boundingBox())?.width ?? 0);
    expect(await gap()).toBeLessThan(32);
    await flip("Widen the pills' gaps");
    await expect.poll(async () => Math.round(await gap())).toBe(32);
    const paint = await styleOf(last, "background-color");
    await flip("Paint the last pill");
    await expect.poll(() => styleOf(last, "background-color")).not.toBe(paint);
    await caption(browser, component, "Pills: wider gaps, and the third has the surface colour.");
  });

  test("a link is cut, tightened and balanced, a notice is named by its id, and the parts of a bar that is an image are no progress bars", async ({
    browser,
    hydrated,
  }) => {
    const component = "Link, Alert and Progress.Section";
    await focusOn(browser, controlDetailsSectionId, component);
    const section = inSection(playwrightPage(hydrated), controlDetailsSectionId);
    const link = section.getByRole("link", { name: controlNames.link, exact: true });
    const flip = async (name: (typeof controlDetails)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await link.evaluate((node) => node.scrollIntoView({ block: "center" }));
    };
    const height = async () => (await link.boundingBox())?.height ?? 0;
    await link.evaluate((node) => node.scrollIntoView({ block: "center" }));

    const loose = await height();
    await caption(browser, component, "Link: before. It takes several lines.");
    await flip("Tighten the link");
    await expect.poll(height).toBeLessThan(loose);
    await caption(browser, component, "Link: its lines stand closer.");
    expect(await styleOf(link, "text-wrap-style")).toBe("auto");
    await flip("Balance the link");
    await expect.poll(() => styleOf(link, "text-wrap-style")).toBe("balance");
    await caption(browser, component, "Link: its lines are about as long as each other.");
    const lines = await height();
    await flip("Cut the link");
    await expect.poll(height).toBeLessThan(lines);
    expect(await link.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    await caption(browser, component, "Link: after. It is one line that ends with dots.");

    const notice = section.getByRole("alert", { name: controlNames.notice, exact: true });
    expect(await notice.getAttribute("id")).toBe(controlNames.noticeId);
    expect(await notice.getAttribute("aria-labelledby")).toBe(`${controlNames.noticeId}-title`);
    expect(await section.getByRole("progressbar").count()).toBe(0);
    expect(await section.getByTitle(controlNames.used, { exact: true }).count()).toBe(1);
    await section
      .getByRole("img", { name: "62 of 100 boxes", exact: true })
      .evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "Notice and bar: one image tells the whole bar.");
  });
});
