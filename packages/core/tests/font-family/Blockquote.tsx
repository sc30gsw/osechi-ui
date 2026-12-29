import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Blockquote } = library;

const reads = {
  Blockquote: [
    ["root", theApps, byTestId("Blockquote")],
    ["icon", theApps, byTestId("Blockquote-icon")],
    ["cite", theApps, byTestId("Blockquote-cite")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const blockquoteFontFamily: FontFamilySection = {
  markup: () => (
    <Blockquote
      data-testid="Blockquote"
      icon="i"
      cite="Source"
      attributes={{
        icon: { "data-testid": "Blockquote-icon" },
        cite: { "data-testid": "Blockquote-cite" },
      }}
    >
      Quote
    </Blockquote>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
