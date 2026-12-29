import { dataListSpec } from "#/spec/DataList.ts";
import { dataListLook } from "#/spec/look/DataList.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dataListRows = {
  DataList: { function: { written: dataListSpec }, look: { written: dataListLook } },
  DataListItem: { coveredBy: "DataList" },
  DataListItemLabel: { coveredBy: "DataList" },
  DataListItemValue: { coveredBy: "DataList" },
} as const satisfies RegistryRows;

type Own = typeof dataListRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
