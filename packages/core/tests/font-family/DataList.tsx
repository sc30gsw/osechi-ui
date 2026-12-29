import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { DataList } = library;

const reads = {
  DataList: [["root", theToken, byTestId("DataList")]],
  DataListItem: [["root", theToken, byTestId("DataList.Item")]],
  DataListItemLabel: [["root", theToken, byTestId("DataList.ItemLabel")]],
  DataListItemValue: [["root", theToken, byTestId("DataList.ItemValue")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const dataListFontFamily: FontFamilySection = {
  markup: () => (
    <DataList data-testid="DataList">
      <DataList.Item data-testid="DataList.Item">
        <DataList.ItemLabel data-testid="DataList.ItemLabel">Status</DataList.ItemLabel>
        <DataList.ItemValue data-testid="DataList.ItemValue">Paid</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
