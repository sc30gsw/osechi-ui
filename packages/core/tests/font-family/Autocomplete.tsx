import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Autocomplete } = library;

const reads = {
  Autocomplete: [["control", theToken, byTestId("Autocomplete")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const autocompleteFontFamily: FontFamilySection = {
  markup: () => <Autocomplete data-testid="Autocomplete" aria-label="City" data={["Tokyo"]} />,
  reads,
  throughTheRoot: [
    {
      name: "Autocomplete",
      markup: (props) => <Autocomplete {...props} label="City" data={["Tokyo"]} />,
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
