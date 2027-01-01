import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  varsResolverSectionId,
  varsResolverSwitch,
  varsResolverTestIds,
} from "#/src/sections/vars-resolver-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/VarsResolverSection.tsx"));

describe("the variables that a component's varsResolver gives in the playground", () => {
  test("a link of the app's own takes the size of a Button, and follows it", async ({
    browser,
    hydrated,
  }) => {
    const component = "Button.varsResolver";
    await focusOn(browser, varsResolverSectionId, component);
    const section = inSection(playwrightPage(hydrated), varsResolverSectionId);
    const button = section.getByTestId(varsResolverTestIds.button);
    const link = section.getByTestId(varsResolverTestIds.link);
    const still = { image: "resolver-size", parts: [button, link] };
    const sizeOf = (element: typeof link) =>
      Promise.all(
        ["height", "font-size", "padding-left", "border-top-left-radius"].map((property) =>
          styleOf(element, property),
        ),
      );

    const small = await sizeOf(button);
    expect(await sizeOf(link)).toEqual(small);
    await caption(browser, component, "変える前：ボタンは sm。アプリのリンクも同じ高さ。", still);
    await section.getByRole("button", { name: varsResolverSwitch, exact: true }).click();
    await expect.poll(async () => (await sizeOf(button))[0]).not.toBe(small[0]);
    await expect.poll(async () => await sizeOf(link)).toEqual(await sizeOf(button));
    await caption(browser, component, "変えた後：ボタンは xl。リンクも同じ高さになった。", still);
  });
});
