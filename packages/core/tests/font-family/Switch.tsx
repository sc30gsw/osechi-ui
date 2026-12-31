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

const { Switch } = library;

const reads = {
  Switch: [
    [
      "label",
      theToken,
      (host) =>
        byTestId("Switch")(host)?.closest("div")?.parentElement?.querySelector("label") ?? null,
    ],
  ],
  SwitchGroup: [["root", theApps, byTestId("Switch.Group")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const switchFontFamily: FontFamilySection = {
  markup: () => (
    <Switch.Group data-testid="Switch.Group" label="Networks">
      <Switch data-testid="Switch" label="Wi-Fi" />
    </Switch.Group>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Switch",
      markup: (props) => <Switch {...props} label="Wi-Fi" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
