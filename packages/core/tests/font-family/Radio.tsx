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

const { Radio } = library;

const reads = {
  Radio: [
    [
      "label",
      theToken,
      (host) =>
        byTestId("Radio")(host)?.closest("div")?.parentElement?.querySelector("label") ?? null,
    ],
  ],
  RadioCard: [["root", theApps, byTestId("Radio.Card")]],
  RadioGroup: [["root", theApps, byTestId("Radio.Group")]],
  RadioIndicator: [["root", theApps, byTestId("Radio.Indicator")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const radioFontFamily: FontFamilySection = {
  markup: () => (
    <Radio.Group data-testid="Radio.Group" label="Cities">
      <Radio data-testid="Radio" label="Tokyo" />
      <Radio.Card data-testid="Radio.Card">
        Osaka <Radio.Indicator data-testid="Radio.Indicator" />
      </Radio.Card>
    </Radio.Group>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Radio",
      markup: (props) => <Radio {...props} label="Tokyo" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
