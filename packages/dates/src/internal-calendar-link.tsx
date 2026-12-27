import { createContext, useContext } from "solid-js";
import type { AwaitedFocus } from "#/src/internal-calendar-focus.ts";
import type { Turn } from "#/src/internal-pages.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

export type TurnedPage = {
  readonly to: Turn;
  readonly period: CalendarLevel;
  readonly date: DateStringValue;
};

type LevelSelects = {
  readonly yearsSelectRange?: readonly [number, number];
  readonly isDisabled: boolean;
};

export type CalendarLink = {
  readonly today: () => DateStringValue;
  readonly columnsToScroll: () => number | undefined;
  readonly hasYearKeys: () => boolean;
  readonly awaitFocus: (awaited: AwaitedFocus | undefined) => void;
  readonly show: (turned: TurnedPage) => void;
  readonly pick: (date: DateStringValue) => void;
  readonly point: (event: MouseEvent, date: DateStringValue) => void;
  readonly choose: (date: DateStringValue) => void;
  readonly selects: () => LevelSelects | undefined;
};

export const CalendarLinkContext = createContext<CalendarLink | null>(null);

export function useCalendarLink(): CalendarLink | undefined {
  return useContext(CalendarLinkContext) ?? undefined;
}
