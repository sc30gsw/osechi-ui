import type * as Library from "#/src/index.ts";
import { type FontFamilySection, library, type Read, theToken } from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { PinInput } = library;

const cellOf = (host: ParentNode) =>
  host.querySelector('[data-testid="PinInput"] input:not([type="hidden"])');

const reads = {
  PinInput: [["cell", theToken, cellOf]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const pinInputFontFamily: FontFamilySection = {
  markup: () => <PinInput data-testid="PinInput" aria-label="Code" length={1} />,
  reads,
  throughTheRoot: [
    {
      name: "PinInput",
      markup: (props) => <PinInput {...props} aria-label="Code" length={1} />,
      parts: [["cell", 'input:not([type="hidden"])']],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
