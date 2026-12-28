import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { paletteToken, primaryPalette } from "../../../packages/core/src/color-table.ts";
import {
  builtComponents,
  builtRootPart,
  builtStableClass,
} from "../../../packages/core/tests/built-library.ts";
import { brandPrimaryColor } from "#/src/sections/theme-setups.ts";
import { located, openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsSections, wholePageInParts } from "#/tests/support/shows-only.ts";
import { styleThroughTheNumber, type Target } from "#/tests/support/targets.ts";

const test = base.extend(showsSections(["ButtonSection", "ChangingPropsSection"]));
const emphasise: Target = { role: "button", name: "Emphasise" };
const followerSelector = '[data-testid="follows"]';
const themedSelector = '[data-testid="themed"]';

type RefRecord = { component: string | null; classes: string[] };

function classWithTheRef(component: string): string {
  if (component === "Tooltip") return builtStableClass("Button", builtRootPart);
  if (component === "TooltipFloating") return builtStableClass("Paper", builtRootPart);
  const part = component === "DropzoneFullScreen" ? "dropzone" : builtRootPart;
  return builtStableClass(component, part);
}

function recordsOfConsumerRefs(): RefRecord[] {
  return [...document.querySelectorAll("[data-ref]")].map((node) => ({
    component: node.getAttribute("data-ref"),
    classes: [...node.classList],
  }));
}

describe("a consumer in a freshly hydrated page", { tags: ["ported"] }, () => {
  test("a class and an attribute that change after the first render reach each component's root, and a class that classes names reaches its part", async ({
    browser,
    expected,
    screen,
    styleOf,
  }) => {
    const button = located(screen, emphasise);
    const follower = browser.locator(followerSelector);
    const followerControl = located(screen, { role: "button", name: "Follows" });

    expect(await styleOf(emphasise, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await button.getAttribute("aria-pressed")).toBe("false");
    expect(await styleThroughTheNumber(browser, follower, "outline-style")).toBe("none");
    const libraryBackground = await styleThroughTheNumber(
      browser,
      followerControl,
      "background-color",
    );
    expect(libraryBackground).not.toBe(expected("danger"));

    await button.click();

    await expect.poll(() => styleOf(emphasise, "background-color")).toBe(expected("danger"));
    expect(await button.getAttribute("aria-pressed")).toBe("true");
    await expect
      .poll(() => styleThroughTheNumber(browser, follower, "outline-style"))
      .toBe("solid");
    expect(
      await styleThroughTheNumber(browser, followerControl, "background-color"),
      "the class that classes.control now names",
    ).toBe(expected("danger"));

    await button.click();
    await screen.getByRole("heading").first().hover();

    await expect
      .poll(() => styleOf(emphasise, "background-color"))
      .toBe(expected(paletteToken(primaryPalette, "6")));
    await expect.poll(() => styleThroughTheNumber(browser, follower, "outline-style")).toBe("none");
    expect(await styleThroughTheNumber(browser, followerControl, "background-color")).toBe(
      libraryBackground,
    );
  });

  test(
    "a consumer's ref receives the root element of every component",
    {
      tags: [
        "rule:check-covers-component-reads",
        "rule:component-rendered-app-source",
        "rule:exported-component-passes-consumer",
      ],
    },
    async ({ app, browser }) => {
      const received: RefRecord[] = [];
      for (const part of wholePageInParts) {
        await openHydrated(app, browser, part);
        received.push(...(await browser.evaluate(recordsOfConsumerRefs)));
      }

      for (const name of builtComponents) {
        const refClass = classWithTheRef(name);
        expect(
          received
            .filter(({ component }) => component === name)
            .map(({ classes }) => classes.includes(refClass)),
          `${name}: render it in the app, and give the consumer's ref the element that carries ${refClass}, once, next to any ref of its own. apps/playground/src/sections pass ref={refOf("${name}")} to one <${name}>, which marks the node it receives with data-ref.`,
        ).toEqual([true]);
      }
    },
  );

  test("a consumer rethemes a subtree by a provider whose theme's primaryColor names another palette, scoped by cssVariablesSelector", async ({
    browser,
    expected,
  }) => {
    await expect
      .poll(() =>
        styleThroughTheNumber(browser, browser.locator(themedSelector), "background-color"),
      )
      .toBe(expected(paletteToken(brandPrimaryColor, "6")));
  });
});
