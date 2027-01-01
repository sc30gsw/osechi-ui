import type * as Library from "#/src/index.ts";
import { type FontFamilySection, library, type Read, theToken } from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { RangeSlider } = library;

const marks = [{ value: 0, label: "Off" }];

const partOf = (part: string) => (host: ParentNode) =>
  host.querySelector(`[data-testid="RangeSlider"] .osechi-RangeSlider-${part}`);

const reads = {
  RangeSlider: [
    ["label", theToken, partOf("label")],
    ["mark label", theToken, partOf("markLabel")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const rangeSliderFontFamily: FontFamilySection = {
  markup: () => (
    <RangeSlider data-testid="RangeSlider" thumbLabel="Price" labelAlwaysOn marks={marks} />
  ),
  reads,
  throughTheRoot: [
    {
      name: "RangeSlider",
      markup: (props) => <RangeSlider {...props} thumbLabel="Price" labelAlwaysOn marks={marks} />,
      parts: [
        ["label", ".osechi-RangeSlider-label"],
        ["mark label", ".osechi-RangeSlider-markLabel"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
