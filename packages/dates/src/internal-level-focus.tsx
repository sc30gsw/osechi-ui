import { createDirection } from "@osechi/core";
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  untrack,
  useContext,
} from "solid-js";
import type { FocusMove } from "#/src/internal-arrows.ts";
import type { ShownPages, Turn } from "#/src/internal-pages.ts";
import { isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

type DrawnTable = {
  readonly body: HTMLTableSectionElement;
  readonly rows: Accessor<readonly (readonly DateStringValue[])[]>;
};

type ControlKeyDown = KeyboardEvent & { readonly currentTarget: HTMLElement };

type LevelFocus = {
  readonly draw: (table: DrawnTable) => void;
  readonly press: (event: ControlKeyDown, from: DateStringValue) => void;
};

export type TurnablePages = ShownPages & { readonly canTurn: (turn: Turn) => boolean };

export type KeyMoves<Command> = {
  readonly commandOf: (event: KeyboardEvent, isRtl: boolean) => Command | undefined;
  readonly move: (
    from: DateStringValue,
    command: Command,
    pages: TurnablePages,
  ) => FocusMove | undefined;
  readonly isYearTurn?: (command: Command) => boolean;
};

type GroupFocusInput<Command> = {
  readonly level: Accessor<CalendarLevel>;
  readonly shown: Accessor<TurnablePages>;
  readonly pages: Accessor<readonly DateStringValue[]>;
  readonly turn: (turned: NonNullable<FocusMove["turn"]>, command: Command) => void;
  readonly keys: Accessor<KeyMoves<Command>>;
};

export const LevelFocusContext = createContext<LevelFocus | null>(null);

export function useLevelFocus(): LevelFocus | undefined {
  return useContext(LevelFocusContext) ?? undefined;
}

function controlIn(table: DrawnTable | undefined, date: DateStringValue): HTMLElement | undefined {
  const rows = table?.rows() ?? [];
  const row = rows.findIndex((dates) => dates.includes(date));
  const cells = table?.body.rows.item(row)?.cells;
  if (cells === undefined) return undefined;
  const beforeDates = cells.length - rows[row].length;
  const cell = cells.item(beforeDates + rows[row].indexOf(date));
  return cell?.querySelector("button") ?? undefined;
}

function isLeft(control: HTMLElement): boolean {
  if (control.isConnected) return !control.matches(":focus");
  const { activeElement, body } = control.ownerDocument;
  return activeElement !== null && activeElement !== body;
}

export function createGroupFocus<Command>(
  input: GroupFocusInput<Command>,
): (column: number) => LevelFocus {
  const direction = createDirection();
  const tables = new Map<number, DrawnTable>();
  let awaited: { readonly date: DateStringValue; readonly from: HTMLElement } | undefined;

  function focus(date: DateStringValue) {
    const drawn = input.pages().map((page, column) => ({
      isOfPage: isSamePeriod(date, page, input.level()),
      control: controlIn(tables.get(column), date),
    }));
    const found =
      drawn.find(({ isOfPage, control }) => isOfPage && control) ??
      drawn.find(({ control }) => control);
    found?.control?.focus();
  }

  const firstPage = createMemo(() => periodStart(input.shown().date, input.level()));
  createEffect(firstPage, () => {
    const asked = awaited;
    awaited = undefined;
    if (asked !== undefined && !isLeft(asked.from)) untrack(() => focus(asked.date));
  });

  return (column) => ({
    draw: (table) => {
      tables.set(column, table);
    },
    press: (event, from) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const keys = input.keys();
      const command = keys.commandOf(event, direction.dir() === "rtl");
      if (command === undefined) return;
      event.preventDefault();
      const move = keys.move(from, command, input.shown());
      if (move === undefined) return;
      if (move.turn === undefined) {
        focus(move.date);
        return;
      }
      awaited = { date: move.date, from: event.currentTarget };
      input.turn(move.turn, command);
    },
  });
}
