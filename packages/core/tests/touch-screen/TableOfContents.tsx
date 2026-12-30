import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { TableOfContents } = library;

export const thisPage = { selector: "body", getDepth: () => 1, getValue: () => "Guide" };

export const tableOfContentsTouch: TouchCases = Object.fromEntries(
  (["rail", "filled", "light"] as const).map((variant) => [
    `TableOfContents control that is active in the ${variant} variant`,
    {
      view: () => <TableOfContents variant={variant} scrollSpyOptions={thisPage} />,
      pressable: ".osechi-TableOfContents-root button",
    },
  ]),
);
