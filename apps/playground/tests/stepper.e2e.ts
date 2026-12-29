import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { stepperNames } from "#/src/sections/stepper-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/StepperSection.tsx"));

const component = "Stepper";
const { account, one, vertical, yellow } = stepperNames;
const sectionId = "stepper";

type Page = ReturnType<typeof playwrightPage>;

type Setting = {
  readonly name: string;
  readonly before: string;
  readonly after: string;
  readonly reads: () => Promise<unknown>;
  readonly from: unknown;
  readonly to: unknown;
};

function driveOf(page: Page) {
  const section = inSection(page, sectionId);
  const stepper = (name: string) => section.locator(`[data-testid="${name}"]`);
  const checkout = stepper("checkout");
  const step = (label: string, of = checkout) => of.getByRole("button").filter({ hasText: label });
  const iconOf = (label: string) => step(label).locator(".osechi-StepperStep-stepIcon");
  const heightOf = (label: string) =>
    iconOf(label).evaluate((icon) => getComputedStyle(icon).height);
  const placeOfTheIcon = (label: string) =>
    step(label).evaluate((button) => {
      const [icon, text] = ["stepIcon", "stepLabel"].map((part) =>
        button.querySelector(`.osechi-StepperStep-${part}`)?.getBoundingClientRect(),
      );
      if (icon === undefined || text === undefined) return "missing";
      if (icon.bottom <= text.top) return "above";
      return icon.left < text.left ? "left" : "right";
    });
  return {
    section,
    stepper,
    checkout,
    step,
    iconOf,
    heightOf,
    placeOfTheIcon,
    active: (of = checkout) => of.locator('[aria-current="step"]').textContent(),
    list: checkout.locator(".osechi-Stepper-steps"),
    content: checkout.locator(".osechi-Stepper-content"),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    says: (text: string) => section.getByText(text).waitFor(),
  };
}

describe("Stepper in a freshly hydrated page", () => {
  test("a press moves the step and its content, and each setting changes the stepper", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { checkout, step, iconOf, heightOf, placeOfTheIcon, active, list, content, press, says } =
      driveOf(page);
    const card = checkout.getByRole("textbox", { name: "Card number", exact: true });
    const tell = (text: string) => caption(browser, component, text);

    await tell("Before: the first step is active, and its content shows.");
    expect(await active()).toBe("1AccountCreate it");
    expect(await content.textContent()).toBe("Choose a name and a password.");
    expect(await card.count()).toBe(0);

    await step("Payment").click();
    await tell("After a press on Payment: it is active, and the card field shows.");
    await card.waitFor();
    await says("Account is done, 3 steps, heard step 2, card removed 0 times");
    await step("Review").focus();
    await page.keyboard.press("Enter");
    await tell("After Enter on Review: its text shows, and the card field was removed.");
    await says("Account is done, 3 steps, heard step 3, card removed 1 times");
    expect(await card.count()).toBe(0);
    await step(account).focus();
    await page.keyboard.press("Space");
    await tell("After Space on Account: the first step is active again.");
    await expect.poll(active).toBe("1AccountCreate it");

    await press("Next");
    await tell("After Next: the controller moved the stepper to Payment.");
    await expect.poll(active).toContain("Payment");
    await press("To the last");
    await tell("After To the last: Review is active.");
    await expect.poll(active).toContain("Review");
    await press("Order");
    await tell("After Order: every step is done, and the last message shows.");
    await expect.poll(() => content.textContent()).toBe("Your order is on its way.");
    await press("Back");
    await tell("After Back: Review is active again.");
    await expect.poll(active).toContain("Review");
    await press("Skip to the end");
    await tell("After Skip to the end: the last message shows.");
    await expect.poll(() => content.textContent()).toBe("Your order is on its way.");
    await press("Start again");
    await tell("After Start again: Account is active.");
    await expect.poll(active).toContain(account);
    await press("To step 2");
    await tell("After To step 2: Payment is active.");
    await expect.poll(active).toContain("Payment");

    const settings: readonly Setting[] = [
      {
        name: vertical,
        before: "the steps are in a row.",
        after: "the steps are in a column, with a line under each icon.",
        reads: () => list.evaluate((steps) => getComputedStyle(steps).flexDirection),
        from: "row",
        to: "column",
      },
      {
        name: "Label below",
        before: "the label is beside the icon.",
        after: "the label is under the icon.",
        reads: () => placeOfTheIcon("Payment"),
        from: "left",
        to: "above",
      },
      {
        name: "Icon on the right",
        before: "the icon is left of the label.",
        after: "the icon is right of the label.",
        reads: () => placeOfTheIcon("Payment"),
        from: "left",
        to: "right",
      },
      {
        name: "Large",
        before: "an icon is 36 pixels high.",
        after: "an icon is 48 pixels high.",
        reads: () => heightOf("Payment"),
        from: "36px",
        to: "48px",
      },
      {
        name: "Square",
        before: "round icons.",
        after: "icons with square corners.",
        reads: () =>
          iconOf("Payment").evaluate((icon) => getComputedStyle(icon).borderTopLeftRadius),
        from: "9999px",
        to: "0px",
      },
      {
        name: "Big icons",
        before: "an icon is 36 pixels high.",
        after: "an icon is 56 pixels high.",
        reads: () => heightOf("Payment"),
        from: "36px",
        to: "56px",
      },
      {
        name: "Wide padding",
        before: "16 pixels above the content.",
        after: "60 pixels above the content.",
        reads: () => content.evaluate((shown) => getComputedStyle(shown).paddingTop),
        from: "16px",
        to: "60px",
      },
      {
        name: "Own icons",
        before: "a tick, then the numbers.",
        after: "the app's own signs for done, active and next.",
        reads: async () =>
          (await checkout.locator(".osechi-StepperStep-stepIcon").allTextContents()).join(" "),
        from: " 2 3",
        to: "● ◐ ○",
      },
      {
        name: "One line",
        before: "steps that do not fit go to the next line.",
        after: "the steps stay on one line.",
        reads: () => list.evaluate((steps) => getComputedStyle(steps).flexWrap),
        from: "wrap",
        to: "nowrap",
      },
      {
        name: "Previous only",
        before: "Review takes a press.",
        after: "Review, which comes next, takes none.",
        reads: () => step("Review").getAttribute("tabindex"),
        from: "0",
        to: "-1",
      },
      {
        name: "Keep content",
        before: "only the active step's content exists.",
        after: "the content of each step and of the end exists, and one shows.",
        reads: async () => {
          const shown = await content.evaluateAll((all) =>
            all.map((each) => each.checkVisibility()),
          );
          return [shown.length, shown.filter(Boolean).length];
        },
        from: [1, 1],
        to: [4, 1],
      },
      {
        name: "Extra step",
        before: "three steps.",
        after: "a fourth step stands in second place, and is the active one.",
        reads: async () => [await checkout.locator("[data-allow-click]").count(), await active()],
        from: [3, "2PaymentPay by card"],
        to: [4, "2GiftWrap it"],
      },
      {
        name: "Right to left",
        before: "Account is at the left.",
        after: "Account is at the right.",
        reads: async () => {
          const [first, last] = [
            await step(account).boundingBox(),
            await step("Review").boundingBox(),
          ];
          return (first?.x ?? 0) < (last?.x ?? 0);
        },
        from: true,
        to: false,
      },
    ];
    for (const { name, before, after, reads, from, to } of settings) {
      await tell(`${name}: before (off), ${before}`);
      await expect.poll(reads).toEqual(from);
      await press(name);
      await tell(`${name}: after (on), ${after}`);
      await expect.poll(reads).toEqual(to);
      await press(name);
    }

    const colours = () =>
      iconOf(account).evaluate((icon) => {
        const { backgroundColor, color } = getComputedStyle(icon);
        return { backgroundColor, color };
      });
    await tell("Yellow: before (off), the done step is blue.");
    const blue = await colours();
    await press(yellow);
    await tell("Yellow: after (on), the done step is yellow with a dark tick.");
    await expect.poll(async () => (await colours()).color).not.toBe(blue.color);
    const onYellow = await colours();
    expect(onYellow.backgroundColor).not.toBe(blue.backgroundColor);
    await press("White tick");
    await tell("White tick: after (on), the tick on yellow is white.");
    await expect.poll(async () => (await colours()).color).toBe("rgb(255, 255, 255)");
  });

  test("each setting of one step changes that step alone", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { step, iconOf, heightOf, placeOfTheIcon, active, press } = driveOf(page);
    const tell = (text: string) => caption(browser, component, text);
    const both = async (reads: (label: string) => Promise<unknown>) => [
      await reads("Payment"),
      await reads("Review"),
    ];
    const signOf = (label: string) => iconOf(label).textContent();
    const partsOf = (label: string, part: string) =>
      step(label).locator(`.osechi-StepperStep-${part}`).count();

    await press("To step 2");
    await expect.poll(active).toContain("Payment");
    const settings: readonly Setting[] = [
      {
        name: "Busy",
        before: "Payment shows its number.",
        after: "Payment shows a loader.",
        reads: () => both((label) => partsOf(label, "stepLoader")),
        from: [0, 0],
        to: [1, 0],
      },
      {
        name: "Own number",
        before: "Payment is step 2.",
        after: "Payment is step 9, so it is not the active one.",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["9", "3"],
      },
      {
        name: "Own size",
        before: "each icon is 36 pixels high.",
        after: "the icon of Payment is 28 pixels high.",
        reads: () => both(heightOf),
        from: ["36px", "36px"],
        to: ["28px", "36px"],
      },
      {
        name: "Own side",
        before: "each icon is left of its label.",
        after: "the icon of Payment is right of its label.",
        reads: () => both(placeOfTheIcon),
        from: ["left", "left"],
        to: ["right", "left"],
      },
      {
        name: "No icon",
        before: "each step has an icon.",
        after: "Payment has only its text.",
        reads: () => both((label) => partsOf(label, "stepIcon")),
        from: [1, 1],
        to: [0, 1],
      },
      {
        name: "Own step icons",
        before: "Payment shows its number.",
        after: "Payment shows the app's sign for active.",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["◧", "3"],
      },
      {
        name: "Marked done",
        before: "Payment shows its number.",
        after: "Payment shows a tick, though it is the active step.",
        reads: () => both(signOf),
        from: ["2", "3"],
        to: ["", "3"],
      },
      {
        name: "Closed",
        before: "Payment takes a press.",
        after: "Payment takes no press.",
        reads: () => both((label) => step(label).getAttribute("tabindex")),
        from: ["0", "0"],
        to: ["-1", "0"],
      },
    ];
    const drive = async ({ name, before, after, reads, from, to }: Setting) => {
      await tell(`${name}: before (off), ${before}`);
      await expect.poll(reads).toEqual(from);
      await press(name);
      await tell(`${name}: after (on), ${after}`);
      await expect.poll(reads).toEqual(to);
      await press(name);
    };
    for (const setting of settings) await drive(setting);

    const edgeOf = (label: string) =>
      iconOf(label).evaluate((icon) => getComputedStyle(icon).borderTopColor);
    await tell("Own colour: before (off), the edge of Payment is blue.");
    const blue = await edgeOf("Payment");
    await press("Own colour");
    await tell("Own colour: after (on), the edge of Payment is red.");
    await expect.poll(() => edgeOf("Payment")).not.toBe(blue);
    await press("Own colour");

    await press(vertical);
    await drive({
      name: "Own line",
      before: "a line goes from Account and from Payment to the next step.",
      after: "Payment has no line under it.",
      reads: async () => [
        await partsOf(account, "verticalSeparator"),
        await partsOf("Payment", "verticalSeparator"),
      ],
      from: [1, 1],
      to: [1, 0],
    });
    await press(vertical);

    await press("Own step icons");
    await press("Marked done");
    await tell("Own step icons with Marked done: Payment shows the app's sign for done.");
    await expect.poll(() => signOf("Payment")).toBe("■");
    await press("Marked done");
    await press("Start again");
    await tell("Own step icons with Account active: Payment shows the app's sign for next.");
    await expect.poll(() => signOf("Payment")).toBe("□");
    await press("Own step icons");

    await press("Previous only");
    await drive({
      name: "Always open",
      before: "with Previous only on, no later step takes a press.",
      after: "Payment takes a press, and Review does not.",
      reads: () => both((label) => step(label).getAttribute("tabindex")),
      from: ["-1", "-1"],
      to: ["0", "-1"],
    });
  });

  test("an app that refuses keeps its step, and a stepper with no handler takes no press", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const { stepper, step, active, press, says } = driveOf(playwrightPage(hydrated));
    const tell = (text: string) => caption(browser, component, text);
    const parcel = stepper("parcel");

    await tell("Before: the app holds the parcel at Sent.");
    expect(await active(parcel)).toBe("2Sent");
    await step("Delivered", parcel).click();
    await tell("After a press on Delivered: the app takes it.");
    await expect.poll(() => active(parcel)).toBe("3Delivered");
    await press("Refuse");
    await step("Packed", parcel).click();
    await tell("Refuse on, after a press on Packed: the app heard, and keeps Delivered.");
    await says("Asked for step 1");
    expect(await active(parcel)).toBe("3Delivered");

    const shown = stepper("shown");
    await tell("An active step with no handler: the steps take no press.");
    expect(await step("Shown", shown).getAttribute("tabindex")).toBe("-1");
    await step("Shown", shown).click();
    expect(await active(shown)).toBe("2Only");

    const own = stepper("own");
    await tell("defaultActive: this stepper starts at its second step.");
    expect(await active(own)).toBe("2Two");
    await step(one, own).click();
    await tell("defaultActive, after a press on One: the stepper moves on its own.");
    await own.getByText("The first page.", { exact: true }).waitFor();
  });

  test("on a phone the steps stay in the page and take a finger, across, down and with labels below", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { step, active, press, checkout } = driveOf(page);
    const size = { width: 360, height: 740 };
    const session =
      browser.name === "chromium" ? await page.context().newCDPSession(page) : undefined;
    if (session === undefined) {
      await page.setViewportSize(size);
    } else {
      await session.send("Emulation.setDeviceMetricsOverride", {
        ...size,
        deviceScaleFactor: 2,
        mobile: true,
      });
      await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    }
    const tap = async (label: string) => {
      const button = step(label);
      if (session === undefined) return button.click();
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      if (box === null) throw new Error(`${label} is not drawn.`);
      const touchPoints = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const outside = () =>
      checkout.evaluate((stepper) =>
        [stepper, ...stepper.querySelectorAll("*")]
          .filter((each) => {
            const { left, right } = each.getBoundingClientRect();
            return left < 0 || right > document.documentElement.clientWidth;
          })
          .map((each) => each.classList.value),
      );

    for (const [name, setting] of [
      ["Across", undefined],
      ["Down", vertical],
      ["Labels below", "Label below"],
    ] as const) {
      if (setting !== undefined) await press(setting);
      await caption(browser, component, `${name}, before a tap: the steps stay in the page.`);
      expect(await outside(), name).toEqual([]);
      for (const label of ["Payment", "Review", account]) {
        await tap(label);
        await caption(browser, component, `${name}, after a tap on ${label}: it is active.`);
        await expect.poll(active).toContain(label);
      }
      if (setting !== undefined) await press(setting);
    }
  });
});
