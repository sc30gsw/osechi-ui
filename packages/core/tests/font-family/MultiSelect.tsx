import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { MultiSelect } = library;

const reads = {
  MultiSelect: [["control", theToken, byTestId("MultiSelect")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const multiSelectFontFamily: FontFamilySection = {
  markup: () => (
    <MultiSelect
      data-testid="MultiSelect"
      aria-label="City"
      data={["Tokyo"]}
      defaultValue={["Tokyo"]}
    />
  ),
  reads,
  throughTheRoot: [
    {
      name: "MultiSelect",
      markup: (props) => (
        <MultiSelect {...props} label="City" data={["Tokyo"]} defaultValue={["Tokyo"]} />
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
