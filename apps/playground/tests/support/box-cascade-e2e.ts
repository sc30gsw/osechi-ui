import { expect, type Screen } from "e2e";
import type { Expected } from "../../../../scripts/expected-values.ts";
import { located, type StyleOf } from "#/tests/support/e2e-playground.ts";

export async function expectTheBoxCascade({
  expected,
  fromMd,
  screen,
  styleOf,
}: {
  expected: Expected;
  fromMd: boolean;
  screen: Screen;
  styleOf: StyleOf;
}): Promise<void> {
  const stylePropMargin = { text: "Style prop margin" } as const;
  const consumerClassMargin = { text: "Consumer class margin" } as const;
  const consumerStyleMargin = { text: "Consumer style margin" } as const;
  const longhandPadding = { text: "Longhand padding" } as const;
  const unsetMargin = { text: "Unset margin" } as const;

  expect(
    await styleOf({ role: "button", name: "Background from a style prop" }, "background-color"),
    "the style prop beats the component default",
  ).toBe(expected("--osechi-color-error"));
  expect(await styleOf(stylePropMargin, "margin-top")).toBe(expected("--osechi-spacing-xl"));
  expect(
    await styleOf(consumerClassMargin, "margin-top"),
    "the consumer's class beats the style prop",
  ).toBe(expected("roomy"));
  expect(
    await styleOf(consumerStyleMargin, "margin-top"),
    "the consumer's style beats the consumer's class and the style prop",
  ).toBe(expected("pinnedMargin"));
  expect(
    await styleOf({ role: "region", name: "Style props" }, "padding-top"),
    "the responsive padding switches from its xs value to its md value at md",
  ).toBe(expected(fromMd ? "--osechi-spacing-lg" : "--osechi-spacing-sm"));
  expect(
    await styleOf(longhandPadding, "padding-top"),
    "the pt longhand beats the p shorthand, at its base and at its md value",
  ).toBe(expected("zero"));
  expect(
    await styleOf(longhandPadding, "padding-bottom"),
    "the p shorthand still sets the sides pt leaves alone",
  ).toBe(expected(fromMd ? "--osechi-spacing-lg" : "--osechi-spacing-xs"));
  expect(
    await styleOf(unsetMargin, "margin-top"),
    "mt=unset inside a Box with mt=xl does not take the outer Box's margin",
  ).toBe(expected("zero"));
  expect(await located(screen, { text: "Hidden from md" }).isVisible(), "hiddenFrom md").toBe(
    !fromMd,
  );
  expect(await located(screen, { text: "Visible from md" }).isVisible(), "visibleFrom md").toBe(
    fromMd,
  );
}
