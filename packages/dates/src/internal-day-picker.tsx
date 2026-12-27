import { createContext, useContext } from "solid-js";
import type { DateStringValue } from "#/src/types.ts";

type DayPicker = {
  readonly pick: (date: DateStringValue) => void;
  readonly hover: (date: DateStringValue) => void;
};

export const DayPickerContext = createContext<DayPicker | null>(null);

export function useDayPicker(): DayPicker | undefined {
  return useContext(DayPickerContext) ?? undefined;
}
