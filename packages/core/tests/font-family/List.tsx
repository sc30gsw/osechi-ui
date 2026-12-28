import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { List } = library;

const reads = {
  List: [["root", theApps, byTestId("List")]],
  ListItem: [["root", theApps, byTestId("List.Item")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const listFontFamily: FontFamilySection = {
  markup: () => (
    <List data-testid="List">
      <List.Item data-testid="List.Item">Item</List.Item>
    </List>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
