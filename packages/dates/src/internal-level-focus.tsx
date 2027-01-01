import { createDirection } from "@osechi/core";
import { type Accessor, createContext, useContext } from "solid-js";
import type { FocusMove, Placed } from "#/src/internal-arrows.ts";
import type { AwaitedFocus } from "#/src/internal-calendar-focus.ts";
import type { ShownPages, Turn } from "#/src/internal-pages.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

type DrawnTable = {
  readonly body: HTMLTableSectionElement;
  readonly rows: Accessor<readonly (readonly DateStringValue[])[]>;
};

export type FocusedControls = "days" | "weeks";

type ControlKeyDown = KeyboardEvent & { readonly currentTarget: HTMLElement };

type LevelFocus = {
  readonly draw: (table: DrawnTable) => void;
  readonly press: (event: ControlKeyDown, from: DateStringValue, on?: FocusedControls) => void;
};

export type TurnablePages = ShownPages & { readonly canTurn: (turn: Turn) => boolean };

export type KeyMoves<Command> = {
  readonly commandOf: (event: KeyboardEvent, isRtl: boolean) => Command | undefined;
  readonly move: (from: Placed, command: Command, pages: TurnablePages) => FocusMove | undefined;
  readonly turnedPeriod?: (command: Command) => CalendarLevel | undefined;
};

type GroupFocusInput<Command> = {
  readonly level: Accessor<CalendarLevel>;
  readonly shown: Accessor<TurnablePages>;
  readonly pages: Accessor<readonly DateStringValue[]>;
  readonly awaitFocus: (awaited: AwaitedFocus | undefined) => void;
  readonly turn: (turned: NonNullable<FocusMove["turn"]>, command: Command) => void;
  readonly keys: (on: FocusedControls) => KeyMoves<Command>;
};

export const LevelFocusContext = createContext<LevelFocus | null>(null);

export function useLevelFocus(): LevelFocus | undefined {
  return useContext(LevelFocusContext) ?? undefined;
}

function controlIn(
  table: DrawnTable | undefined,
  date: DateStringValue,
  on: FocusedControls,
): HTMLElement | undefined {
  const rows = table?.rows() ?? [];
  const row = rows.findIndex((dates) =>
    on === "weeks" ? dates[0] === date : dates.includes(date),
  );
  const cells = table?.body.rows.item(row)?.cells;
  if (cells === undefined) return undefined;
  const beforeDates = cells.length - rows[row].length;
  const cell = cells.item(on === "weeks" ? 0 : beforeDates + rows[row].indexOf(date));
  return cell?.querySelector("button") ?? undefined;
}

export function createGroupFocus<Command>(
  input: GroupFocusInput<Command>,
): (column: number) => LevelFocus {
  const direction = createDirection();
  const tables = new Map<number, DrawnTable>();
  function controlOnAnyPage(date: DateStringValue, on: FocusedControls): HTMLElement | undefined {
    const drawn = input.pages().map((page, column) => ({
      isOfPage: isSamePeriod(date, page, input.level()),
      control: controlIn(tables.get(column), date, on),
    }));
    const placed =
      drawn.find(({ isOfPage, control }) => isOfPage && control) ??
      drawn.find(({ control }) => control);
    return placed?.control;
  }

  return (column) => ({
    draw: (table) => {
      tables.set(column, table);
    },
    press: (event, from, on = "days") => {
      if (event.defaultPrevented || event.altKey) return;
      const keys = input.keys(on);
      const command = keys.commandOf(event, direction.dir() === "rtl");
      if (command === undefined) return;
      event.preventDefault();
      input.awaitFocus(undefined);
      const move = keys.move({ date: from, column }, command, input.shown());
      if (move === undefined) return;
      if (move.turn === undefined) {
        controlIn(tables.get(move.column), move.date, on)?.focus();
        return;
      }
      input.awaitFocus({
        from: event.currentTarget,
        find: () => controlOnAnyPage(move.date, on),
      });
      input.turn(move.turn, command);
    },
  });
}
