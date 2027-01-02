import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Listbox } = library;

const reads = {
  Listbox: [["root", theApps, byTestId("Listbox")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const listboxFontFamily: FontFamilySection = {
  markup: () => <Listbox data-testid="Listbox" label="City" data={["Tokyo"]} />,
  reads,
  throughTheRoot: [
    {
      name: "Listbox",
      markup: (props) => <Listbox {...props} label="City" data={["Tokyo"]} />,
      parts: [
        ["label", '[class*="Listbox-label"]'],
        ["option", '[role="option"]'],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
