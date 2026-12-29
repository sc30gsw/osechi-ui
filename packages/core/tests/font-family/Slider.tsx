import type * as Library from "#/src/index.ts";
import { type FontFamilySection, library, type Read, theToken } from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Slider } = library;

const marks = [{ value: 0, label: "Off" }];

const partOf = (part: string) => (host: ParentNode) =>
  host.querySelector(`[data-testid="Slider"] .osechi-Slider-${part}`);

const reads = {
  Slider: [
    ["label", theToken, partOf("label")],
    ["mark label", theToken, partOf("markLabel")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const sliderFontFamily: FontFamilySection = {
  markup: () => <Slider data-testid="Slider" thumbLabel="Volume" labelAlwaysOn marks={marks} />,
  reads,
  throughTheRoot: [
    {
      name: "Slider",
      markup: (props) => <Slider {...props} thumbLabel="Volume" labelAlwaysOn marks={marks} />,
      parts: [
        ["label", ".osechi-Slider-label"],
        ["mark label", ".osechi-Slider-markLabel"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
