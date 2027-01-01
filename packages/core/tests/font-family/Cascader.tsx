import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Cascader } = library;

const reads = {
  Cascader: [["control", theToken, byTestId("Cascader")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const cascaderFontFamily: FontFamilySection = {
  markup: () => (
    <Cascader
      data-testid="Cascader"
      aria-label="City"
      data={[{ value: "tokyo", label: "Tokyo" }]}
    />
  ),
  reads,
  throughTheRoot: [
    {
      name: "Cascader",
      markup: (props) => (
        <Cascader {...props} label="City" data={[{ value: "tokyo", label: "Tokyo" }]} />
      ),
      parts: [
        ["label", "label"],
        ["field", "input"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
