import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ProgressSection.tsx"));

const component = "Progress";
const sectionId = "progress";

function drawnIn(filled: HTMLElement | SVGElement) {
  const track = filled.parentElement;
  const text = document.querySelector('[data-testid="progress-photos"]');
  if (track === null || text === null) throw new Error("the section draws no track or no label");
  const bar = filled.getBoundingClientRect();
  const box = track.getBoundingClientRect();
  const style = getComputedStyle(filled);
  return {
    across: Math.round((100 * bar.width) / box.width),
    up: Math.round((100 * bar.height) / box.height),
    thickness: Math.min(box.width, box.height),
    fromTheLeft: bar.left - box.left < 1,
    fromTheRight: box.right - bar.right < 1,
    fromTheBottom: box.bottom - bar.bottom < 1,
    corner: getComputedStyle(track).borderTopLeftRadius,
    shine: style.backgroundImage !== "none",
    moves: style.animationName !== "none",
    background: style.backgroundColor,
    whiteText: getComputedStyle(text).color === "rgb(255, 255, 255)",
  };
}

type Drawn = ReturnType<typeof drawnIn>;

const changes = [
  ["Shine", "The leading end of the filled part is lit.", { shine: false }, { shine: true }],
  [
    "Animated",
    "A light passes along the filled part.",
    { shine: false, moves: false },
    { shine: true, moves: true },
  ],
  ["Large", "The bar grows from 8 to 16 pixels.", { thickness: 8 }, { thickness: 16 }],
  [
    "Small corners",
    "The ends go from round to 2 pixel corners.",
    { corner: "4px" },
    { corner: "2px" },
  ],
  [
    "White text",
    "The text on yellow turns from dark to white.",
    { whiteText: false },
    { whiteText: true },
  ],
  [
    "Stand up",
    "The bar stands up and fills from the bottom.",
    { across: 40, up: 100 },
    { across: 100, up: 40, fromTheBottom: true, thickness: 8 },
  ],
  [
    "Right to left",
    "The bar fills from the right.",
    { fromTheLeft: true, fromTheRight: false },
    { fromTheLeft: false, fromTheRight: true },
  ],
] as const satisfies readonly (readonly [string, string, Partial<Drawn>, Partial<Drawn>])[];

describe("Progress in a freshly hydrated page", () => {
  test("the buttons after it hydrate, and each one changes the bars, checked with its prop off and then on", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const upload = section.getByRole("progressbar", { name: "Upload", exact: true });
    const drawn = () => upload.evaluate(drawnIn);
    const flip = (name: string) => section.getByRole("button", { name, exact: true }).click();

    for (const [name, check, before, after] of changes) {
      await caption(browser, component, `${name}: before (off). ${check}`);
      await expect.poll(drawn).toMatchObject(before);
      await flip(name);
      await caption(browser, component, `${name}: after (on). ${check}`);
      await expect.poll(drawn).toMatchObject(after);
      await flip(name);
    }

    await caption(browser, component, "Green: before (off). The bar has the primary colour.");
    const { background } = await drawn();
    await flip("Green");
    await caption(browser, component, "Green: after (on). The bar is green.");
    await expect.poll(async () => (await drawn()).background).not.toBe(background);
    await flip("Green");

    await caption(browser, component, "Indeterminate: before (off). The bar stands at 40%.");
    expect(await upload.getAttribute("aria-valuenow")).toBe("40");
    await flip("Indeterminate");
    await caption(
      browser,
      component,
      "Indeterminate: after (on). A short bar passes along the track, and a reader hears no value.",
    );
    await expect.poll(async () => (await drawn()).moves).toBe(true);
    expect(await upload.getAttribute("aria-valuenow")).toBeNull();
    const placeOf = () => upload.evaluate((passing) => passing.getBoundingClientRect().left);
    const place = await placeOf();
    await expect.poll(placeOf).not.toBe(place);
    await flip("Indeterminate");
    expect(await upload.getAttribute("aria-valuenow")).toBe("40");

    await caption(browser, component, "Count the files: before (off). A reader hears 40%.");
    expect(await upload.getAttribute("aria-valuetext")).toBe("40%");
    await flip("Count the files");
    await caption(
      browser,
      component,
      "Count the files: after (on). A reader hears 2 of 5 files. Nothing looks different.",
    );
    expect(await upload.getAttribute("aria-valuetext")).toBe("2 of 5 files");
    await flip("Count the files");

    await flip("Slow");
    await caption(browser, component, "Fill 80%: before (off, at 40%).");
    await expect.poll(async () => (await drawn()).across).toBe(40);
    await upload.evaluate((filled) => {
      filled.addEventListener("transitionend", (event) => {
        const { propertyName, elapsedTime } = event as TransitionEvent;
        filled.dataset["moved"] = `${propertyName} ${elapsedTime.toFixed(1)}s`;
      });
    });
    await flip("Fill 80%");
    await caption(
      browser,
      component,
      "Fill 80%: after (on). The bar moved to 80% over 800 ms, and its value reads 80%.",
    );
    await expect.poll(() => upload.getAttribute("data-moved")).toBe("width 0.8s");
    await expect.poll(async () => (await drawn()).across).toBe(80);
    expect(await upload.getAttribute("aria-valuetext")).toBe("80%");
  });

  test("the light rests and a new value shows at once for a user who asks for reduced motion", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await focusOn(browser, sectionId, component);
    const section = inSection(page, sectionId);
    const upload = section.getByRole("progressbar", { name: "Upload", exact: true });

    await section.getByRole("button", { name: "Indeterminate", exact: true }).click();
    await caption(browser, component, "Reduced motion: an indeterminate bar rests at the start.");
    expect(await upload.evaluate(drawnIn)).toMatchObject({ moves: false, fromTheLeft: true });
    expect(await upload.getAttribute("aria-valuenow")).toBeNull();
    await section.getByRole("button", { name: "Indeterminate", exact: true }).click();

    await section.getByRole("button", { name: "Animated", exact: true }).click();
    await caption(
      browser,
      component,
      "Reduced motion: before. The light rests at the leading end.",
    );
    expect(await upload.evaluate(drawnIn)).toMatchObject({
      across: 40,
      shine: true,
      moves: false,
    });

    await section.getByRole("button", { name: "Fill 80%", exact: true }).click();
    expect(await upload.evaluate((filled) => filled.getAnimations().length)).toBe(0);
    await caption(browser, component, "Reduced motion: after. 80% shows at once.");
    expect((await upload.evaluate(drawnIn)).across).toBe(80);

    await section.getByRole("button", { name: "Stand up", exact: true }).click();
    await caption(
      browser,
      component,
      "Reduced motion, standing up: the light rests at the top, at 80%.",
    );
    expect(await upload.evaluate(drawnIn)).toMatchObject({ up: 80, shine: true, moves: false });

    await section.getByRole("button", { name: "Fill 80%", exact: true }).click();
    expect(await upload.evaluate((filled) => filled.getAnimations().length)).toBe(0);
    await caption(browser, component, "Reduced motion, standing up: 40% shows at once.");
    expect((await upload.evaluate(drawnIn)).up).toBe(40);
  });
});
