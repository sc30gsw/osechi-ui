import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PortalSection.tsx"));

describe("the Portal section in a freshly hydrated page", () => {
  test("each portal lands where it should, checked with its switch on and off", async ({
    browser,
    hydrated,
    screen,
  }) => {
    await focusOn(browser, "portal", "Portal", ["#portal-own", "[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const toggle = (name: string) => screen.getByRole("button", { name, exact: true }).click();
    const parentOf = (testId: string) => page.getByTestId(testId).locator("..");
    const turnOn = async (name: string, check: string, expectBefore: () => Promise<void>) => {
      await caption(browser, "Portal", `${name}: before (off). ${check}`);
      await expectBefore();
      await toggle(name);
      await caption(browser, "Portal", `${name}: after (on). ${check}`);
    };

    await caption(
      browser,
      "Portal",
      "Own node: before (on). The red-bordered badge at the bottom right is a Portal in a node of its own.",
    );
    const own = parentOf("portal-own-content");
    await expect.poll(() => own.count()).toBe(1);
    expect(await own.getAttribute("id")).toBe("portal-own");
    expect(await own.getAttribute("class")).toContain("portal-own");
    expect(await own.getAttribute("data-osechi-shared-portal-node")).toBeNull();
    expect(await own.getAttribute("data-ref")).toBe("Portal");
    await toggle("Own node");
    await caption(browser, "Portal", "Own node: after (off). The badge is gone.");
    await expect.poll(() => page.getByTestId("portal-own-content").count()).toBe(0);
    await toggle("Own node");

    await turnOn(
      "Shared node",
      "A red-bordered badge appears at the bottom left, in the body's shared node, which takes no id or class of the Portal.",
      async () => expect(await page.getByTestId("portal-shared").count()).toBe(0),
    );
    const shared = parentOf("portal-shared");
    await expect.poll(() => shared.count()).toBe(1);
    expect(await shared.getAttribute("data-osechi-shared-portal-node")).not.toBeNull();
    expect(await shared.getAttribute("data-portal")).toBe("true");
    expect(await shared.getAttribute("id")).toBeNull();
    expect(await shared.getAttribute("class")).toBeNull();
    await toggle("Shared node");
    await caption(browser, "Portal", "Shared node: off again. The badge is gone.");
    await expect.poll(() => page.getByTestId("portal-shared").count()).toBe(0);

    await turnOn(
      "Selector target",
      "The Portal's paragraph appears inside the target box.",
      async () =>
        expect(await page.getByTestId("portal-target").getByTestId("portal-selected").count()).toBe(
          0,
        ),
    );
    await expect
      .poll(() => page.getByTestId("portal-target").getByTestId("portal-selected").count())
      .toBe(1);
    await toggle("Selector target");
    await caption(browser, "Portal", "Selector target: off again. The target box is empty.");
    await expect
      .poll(() => page.getByTestId("portal-target").getByTestId("portal-selected").count())
      .toBe(0);

    const framed = page.frameLocator("[data-testid=portal-frame]").getByTestId("portal-framed");
    await turnOn(
      "Frame target",
      "The Portal's paragraph appears inside the frame, which is a document of its own.",
      async () => expect(await framed.count()).toBe(0),
    );
    await expect.poll(() => framed.count()).toBe(1);
    await toggle("Frame target");
    await caption(browser, "Portal", "Frame target: off again. The frame is empty.");
    await expect.poll(() => framed.count()).toBe(0);

    await turnOn(
      "Move the paragraph",
      "The moving paragraph leaves the source box and lands in the target box.",
      async () => {
        expect(await page.getByTestId("portal-source").getByTestId("portal-moving").count()).toBe(
          1,
        );
        expect(await page.getByTestId("portal-target").getByTestId("portal-moving").count()).toBe(
          0,
        );
      },
    );
    await expect
      .poll(() => page.getByTestId("portal-target").getByTestId("portal-moving").count())
      .toBe(1);
    expect(await page.getByTestId("portal-source").getByTestId("portal-moving").count()).toBe(0);
    await toggle("Move the paragraph");
    await caption(
      browser,
      "Portal",
      "Move the paragraph: off again. The paragraph is back in the source box.",
    );
    await expect
      .poll(() => page.getByTestId("portal-source").getByTestId("portal-moving").count())
      .toBe(1);
    expect(await page.getByTestId("portal-target").getByTestId("portal-moving").count()).toBe(0);
  });

  test("a focus trap holds focus in its box while Hold focus is on, and lets go while it is off", async ({
    browser,
    hydrated,
    screen,
  }) => {
    await focusOn(browser, "portal", "Portal");
    const page = playwrightPage(hydrated);
    const trap = page.getByRole("group", { name: "Focus trap" });
    const insideTrap = () => trap.evaluate((node) => node.contains(document.activeElement));
    const onAnElementOutside = () =>
      trap.evaluate(
        (node) =>
          document.activeElement !== document.body && !node.contains(document.activeElement),
      );
    const tabsOutOfTheBox = async () => {
      await page.getByRole("button", { name: "First in the trap" }).focus();
      for (let press = 0; press < 2; press += 1) await page.keyboard.press("Tab");
      expect(await insideTrap()).toBe(false);
    };

    await caption(
      browser,
      "Portal",
      "Hold focus: before (off). Tab from the first button runs out of the box.",
    );
    await tabsOutOfTheBox();

    await screen.getByRole("button", { name: "Hold focus", exact: true }).click();
    await caption(
      browser,
      "Portal",
      "Hold focus: after (on). Focus moves into the box and four Tab presses never reach the button after it.",
    );
    await expect.poll(insideTrap).toBe(true);
    for (let press = 0; press < 4; press += 1) {
      await page.keyboard.press("Tab");
      expect(await onAnElementOutside()).toBe(false);
    }
    await expect.poll(insideTrap).toBe(true);
    await page.keyboard.press("Escape");
    await expect
      .poll(() =>
        page.getByRole("button", { name: "Hold focus", exact: true }).getAttribute("aria-pressed"),
      )
      .toBe("false");
    await caption(
      browser,
      "Portal",
      "Hold focus: off again, let go with Escape from the keyboard. Tab leaves the box once more.",
    );
    await tabsOutOfTheBox();
  });
});
