import type { Carrier } from "@osechi/core/authoring";
import { createContext, useContext } from "solid-js";

export type HeaderPart =
  | "calendarHeader"
  | "calendarHeaderControl"
  | "calendarHeaderControlIcon"
  | "calendarHeaderLevel";

export type MonthCarriedPart = "weekdaysRow" | "weekday" | "day";

export type MonthPart =
  | MonthCarriedPart
  | "month"
  | "monthThead"
  | "monthTbody"
  | "monthRow"
  | "monthCell"
  | "weekNumber";

type ListPart<List extends string> = List | `${List}${"Row" | "Cell" | "Control"}`;

export type MonthsListPart = ListPart<"monthsList">;
export type QuartersListPart = ListPart<"quartersList">;
export type YearsListPart = ListPart<"yearsList">;

export type LevelPart =
  | "levelsGroup"
  | "calendarHeaderSelect"
  | HeaderPart
  | MonthPart
  | MonthsListPart
  | QuartersListPart
  | YearsListPart;

export const LevelCarrierContext = createContext<Carrier<LevelPart> | null>(null);

export function useLevelCarrier(): Carrier<LevelPart> | undefined {
  return useContext(LevelCarrierContext) ?? undefined;
}

export const MonthCarrierContext = createContext<Carrier<MonthCarriedPart> | null>(null);

export function useMonthCarrier(): Carrier<MonthCarriedPart> | undefined {
  return useContext(MonthCarrierContext) ?? undefined;
}
