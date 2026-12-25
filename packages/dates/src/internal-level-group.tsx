import type { JSX } from "@solidjs/web";
import { createMemo, For, omit } from "solid-js";
import { type Direction, directionOf } from "#/src/internal-arrows.ts";
import { isOutOfBounds } from "#/src/internal-bounds.ts";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import type { DateListLevelSettings, GetDateListControlProps } from "#/src/internal-date-list.tsx";
import { createGroupFocus, type KeyMoves, LevelFocusContext } from "#/src/internal-level-focus.tsx";
import {
  isTurnOff,
  type LevelHeaderSettings,
  type TurnSettings,
} from "#/src/internal-level-header.tsx";
import { moveInList } from "#/src/internal-list-focus.ts";
import type { ListedPeriod } from "#/src/internal-lists.ts";
import { pageDates } from "#/src/internal-pages.ts";
import { invalidDate } from "#/src/internal-values.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

type PagesSettings = {
  /** How many pages to show next to each other. The first has the previous button and the last has the next one. */
  numberOfColumns?: number;
  /** The accessible name of each label, in place of its text: one text for all of them, or a function that gets a day of the page as `YYYY-MM-DD`. */
  levelControlAriaLabel?: string | ((page: DateStringValue) => string);
  /** Not taken: the pages are the content. */
  children?: never;
};

export type LevelGroupSettings = Omit<
  LevelHeaderSettings,
  "withPrevious" | "withNext" | "levelControlAriaLabel"
> &
  PagesSettings;

export const pagesSettings = [
  "numberOfColumns",
  "levelControlAriaLabel",
  "children",
] as const satisfies readonly (keyof PagesSettings)[];

export const groupHeaderSettings = [
  "previousIcon",
  "nextIcon",
  "previousLabel",
  "nextLabel",
  "onPrevious",
  "onNext",
  "previousDisabled",
  "nextDisabled",
  "headerControlsOrder",
  "size",
  "fullWidth",
] as const satisfies readonly (keyof LevelGroupSettings)[];

export const groupListSettings = [
  "minDate",
  "maxDate",
  "locale",
  "withCellSpacing",
] as const satisfies readonly (keyof DateListLevelSettings)[];

export function settingsOf<Props extends object, const Name extends keyof Props>(
  props: Props,
  names: readonly Name[],
): Pick<Props, Name> {
  const passed: readonly PropertyKey[] = names;
  return omit(props, (key) => !passed.includes(key)) as Pick<Props, Name>;
}

type ListSettings = {
  readonly period: ListedPeriod;
  readonly limits: () => Pick<DateListLevelSettings, "minDate" | "maxDate">;
  readonly controlProps: () => GetDateListControlProps | undefined;
};

export function listKeys(list: ListSettings): KeyMoves<Direction> {
  const isDisabled = (date: DateStringValue) => {
    const { minDate, maxDate } = list.limits();
    const bounds = { minDate: toDateString(minDate), maxDate: toDateString(maxDate) };
    const given = list.controlProps()?.(date);
    return Boolean({ disabled: isOutOfBounds(date, list.period, bounds), ...given }.disabled);
  };
  return {
    commandOf: ({ key }, isRtl) => directionOf(key, isRtl),
    move: (from, direction, pages) =>
      moveInList(from, direction, { ...pages, period: list.period, isDisabled }),
  };
}

type ShownLevel = Required<Pick<LevelHeaderSettings, "withPrevious" | "withNext">> &
  Pick<LevelHeaderSettings, "levelControlAriaLabel"> & { readonly page: DateStringValue };

type LevelPagesProps<Command> = {
  level: CalendarLevel;
  date: DateStringValue;
  settings: LevelGroupSettings & TurnSettings;
  keys: KeyMoves<Command>;
  children: (shown: ShownLevel) => JSX.Element;
};

export function LevelPages<Command>(props: LevelPagesProps<Command>): JSX.Element {
  const calendar = useCalendarLink();
  const pages = createMemo(() =>
    pageDates(props.date, props.level, props.settings.numberOfColumns),
  );
  const handlerOf = { previous: "onPrevious", next: "onNext" } as const;
  const focusOf = createGroupFocus<Command>({
    level: () => props.level,
    shown: () => ({
      date: props.date,
      numberOfColumns: pages().length,
      columnsToScroll: calendar?.columnsToScroll(),
      canTurn: (turn) =>
        props.settings[handlerOf[turn]] !== undefined &&
        !isTurnOff(
          turn,
          props.settings,
          { date: props.date, numberOfColumns: pages().length },
          props.level,
        ),
    }),
    pages,
    turn: ({ to, showing }, command) => {
      if (calendar === undefined) {
        props.settings[handlerOf[to]]?.();
        return;
      }
      const period = props.keys.isYearTurn?.(command) ? "year" : props.level;
      calendar.show({ to, period, date: showing });
    },
    keys: () => props.keys,
  });
  const nameOf = (page: DateStringValue) => {
    const given = props.settings.levelControlAriaLabel;
    if (typeof given !== "function") return given;
    return page === invalidDate ? undefined : given(page);
  };
  return (
    <For each={pages()} keyed={false}>
      {(page, column) => (
        <LevelFocusContext value={focusOf(column)}>
          {props.children({
            get page() {
              return page();
            },
            get withPrevious() {
              return column === 0;
            },
            get withNext() {
              return column === pages().length - 1;
            },
            get levelControlAriaLabel() {
              return nameOf(page());
            },
          })}
        </LevelFocusContext>
      )}
    </For>
  );
}
