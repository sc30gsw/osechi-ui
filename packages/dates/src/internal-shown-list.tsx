import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { GetDateListControlProps, StyledPart } from "#/src/internal-date-list.tsx";
import type { ListedPeriod } from "#/src/internal-lists.ts";
import type { DateLabelFormat, DateStringValue } from "#/src/types.ts";

export type ListPartRole = "table" | "row" | "cell" | "control";

export type ShownList = {
  readonly period: ListedPeriod;
  readonly format: DateLabelFormat<JSX.Element>;
  readonly controlProps: GetDateListControlProps | undefined;
  readonly part: (role: ListPartRole) => StyledPart;
  readonly pick: (date: DateStringValue) => void;
  readonly point: (event: MouseEvent, date: DateStringValue) => void;
};

export const ListOfAYearContext = createContext<ShownList | null>(null);

export function useListOfAYear(): ShownList | undefined {
  return useContext(ListOfAYearContext) ?? undefined;
}
