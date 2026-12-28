import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Textarea } = library;

const reads = {
  Textarea: [
    ["control", theToken, byTestId("Textarea")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("Textarea")(host)?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const textareaFontFamily: FontFamilySection = {
  markup: () => <Textarea data-testid="Textarea" label="Notes" />,
  reads,
  throughTheRoot: [
    {
      name: "Textarea",
      markup: (props) => <Textarea {...props} label="Notes" />,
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
