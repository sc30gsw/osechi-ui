import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type DataListPart = "item" | "itemLabel" | "itemValue";

export const DataListContext = createContext<Carrier<DataListPart> | null>(null);

export const useDataList = requiredContext(DataListContext, "DataList");
