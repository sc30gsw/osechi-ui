import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Checkbox } = library;

const reads = {
  Checkbox: [
    [
      "label",
      theToken,
      (host) =>
        byTestId("Checkbox")(host)?.closest("div")?.parentElement?.querySelector("label") ?? null,
    ],
  ],
  CheckboxCard: [["root", theApps, byTestId("Checkbox.Card")]],
  CheckboxGroup: [["root", theApps, byTestId("Checkbox.Group")]],
  CheckboxIndicator: [["root", theApps, byTestId("Checkbox.Indicator")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const checkboxFontFamily: FontFamilySection = {
  markup: () => (
    <Checkbox.Group data-testid="Checkbox.Group" label="Cities">
      <Checkbox data-testid="Checkbox" label="Tokyo" />
      <Checkbox.Card data-testid="Checkbox.Card">
        Osaka <Checkbox.Indicator data-testid="Checkbox.Indicator" />
      </Checkbox.Card>
    </Checkbox.Group>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Checkbox",
      markup: (props) => <Checkbox {...props} label="Tokyo" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
