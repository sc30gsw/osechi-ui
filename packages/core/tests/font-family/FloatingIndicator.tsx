import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import { detachedElement } from "#/spec/fixtures.ts";

const { FloatingIndicator } = library;

const reads = {
  FloatingIndicator: [["root", theApps, byTestId("FloatingIndicator")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const floatingIndicatorFontFamily: FontFamilySection = {
  markup: () => (
    <FloatingIndicator
      target={detachedElement()}
      parent={detachedElement()}
      data-testid="FloatingIndicator"
    >
      Chosen
    </FloatingIndicator>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
