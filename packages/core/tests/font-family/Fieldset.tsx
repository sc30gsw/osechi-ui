import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Fieldset } = library;

const reads = {
  Fieldset: [
    ["root", theApps, byTestId("Fieldset")],
    ["legend", theToken, inside("Fieldset", "legend > span")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const fieldsetFontFamily: FontFamilySection = {
  markup: () => (
    <Fieldset data-testid="Fieldset" legend="Address">
      Fields
    </Fieldset>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Fieldset",
      markup: (props) => <Fieldset {...props} legend="Address" />,
      parts: [["legend", "legend > span"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
