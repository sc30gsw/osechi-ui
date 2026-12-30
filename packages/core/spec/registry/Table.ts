import { tableLook } from "#/spec/look/Table.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tableSpec } from "#/spec/Table.ts";

export const tableRows = {
  Table: { function: { written: tableSpec }, look: { written: tableLook } },
  TableCaption: { coveredBy: "Table" },
  TableDataRenderer: { coveredBy: "Table" },
  TableScrollContainer: { coveredBy: "Table" },
  TableTbody: { coveredBy: "Table" },
  TableTd: { coveredBy: "Table" },
  TableTfoot: { coveredBy: "Table" },
  TableTh: { coveredBy: "Table" },
  TableThead: { coveredBy: "Table" },
  TableTr: { coveredBy: "Table" },
} as const satisfies RegistryRows;

type Own = typeof tableRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
