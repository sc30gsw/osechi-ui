import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Mentions } = library;

const reads = {
  Mentions: [["control", theToken, byTestId("Mentions")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const mentionsFontFamily: FontFamilySection = {
  markup: () => <Mentions data-testid="Mentions" aria-label="Comment" defaultValue="Hey" />,
  reads,
  throughTheRoot: [
    {
      name: "Mentions",
      markup: (props) => <Mentions {...props} label="Comment" defaultValue="Hey" />,
      parts: [
        ["label", "label"],
        ["field", "textarea"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
