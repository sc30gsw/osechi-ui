import type { Carrier } from "@osechi/core/authoring";
import { createContext, useContext } from "solid-js";

export type MonthCarriedPart = "weekdaysRow" | "weekday" | "day";

export const MonthCarrierContext = createContext<Carrier<MonthCarriedPart> | null>(null);

export function useMonthCarrier(): Carrier<MonthCarriedPart> | undefined {
  return useContext(MonthCarrierContext) ?? undefined;
}
