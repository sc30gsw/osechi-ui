import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { NativeSelect } = library;

const reads = {
  NativeSelect: [
    ["control", theToken, byTestId("NativeSelect")],
    ["option", theToken, (host) => byTestId("NativeSelect")(host)?.querySelector("option") ?? null],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const nativeSelectFontFamily: FontFamilySection = {
  markup: () => <NativeSelect data-testid="NativeSelect" aria-label="City" data={["Tokyo"]} />,
  reads,
  throughTheRoot: [
    {
      name: "NativeSelect",
      markup: (props) => <NativeSelect {...props} label="City" data={["Tokyo"]} />,
      parts: [
        ["label", "label"],
        ["field", "select"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
