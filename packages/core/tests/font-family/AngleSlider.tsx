import type * as Library from "#/src/index.ts";
import { type FontFamilySection, library, type Read, theToken } from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { AngleSlider } = library;

const marks = [{ value: 0, label: "N" }];

const partOf = (part: string) => (host: ParentNode) =>
  host.querySelector(`[data-testid="AngleSlider"] .osechi-AngleSlider-${part}`);

const reads = {
  AngleSlider: [
    ["label", theToken, partOf("label")],
    ["mark", theToken, partOf("mark")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const angleSliderFontFamily: FontFamilySection = {
  markup: () => <AngleSlider data-testid="AngleSlider" aria-label="Angle" marks={marks} />,
  reads,
  throughTheRoot: [
    {
      name: "AngleSlider",
      markup: (props) => <AngleSlider {...props} aria-label="Angle" marks={marks} />,
      parts: [
        ["label", ".osechi-AngleSlider-label"],
        ["mark", ".osechi-AngleSlider-mark"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
