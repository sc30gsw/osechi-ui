import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { OverflowList } = library;

const reads = {
  OverflowList: [["root", theApps, byTestId("OverflowList")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const overflowListFontFamily: FontFamilySection = {
  markup: () => (
    <OverflowList
      data={["Tea"]}
      data-testid="OverflowList"
      renderItem={(item) => String(item)}
      renderOverflow={() => "more"}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
