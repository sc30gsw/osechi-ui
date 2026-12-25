import { createDirection } from "@osechi/core";
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createRenderEffect,
  untrack,
  useContext,
} from "solid-js";
import type { FocusMove, Placed } from "#/src/internal-arrows.ts";
import type { CalendarLevel, ShownPages, Turn } from "#/src/internal-pages.ts";
import { isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import type { DateStringValue } from "#/src/types.ts";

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
  readonly move: (from: Placed, command: Command, pages: TurnablePages) => FocusMove | undefined;
};

type GroupFocusInput<Command> = {
  readonly level: Accessor<CalendarLevel>;
  readonly shown: Accessor<TurnablePages>;
  readonly pages: Accessor<readonly DateStringValue[]>;
  readonly turn: (to: Turn) => void;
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

function isFocused(control: HTMLElement): boolean {
  const root = control.getRootNode();
  return "activeElement" in root && root.activeElement === control;
}

function hasLostFocus(control: HTMLButtonElement): boolean {
  const canKeepFocus = !control.disabled && control.checkVisibility({ visibilityProperty: true });
  if (canKeepFocus) return false;
  const { activeElement, body } = control.ownerDocument;
  return activeElement === null || activeElement === body || isFocused(control);
}

export function createGroupFocus<Command>(
  input: GroupFocusInput<Command>,
): (column: number) => LevelFocus {
  const direction = createDirection();
  const tables = new Map<number, DrawnTable>();
  let awaited: { readonly date: DateStringValue; readonly from: HTMLElement } | undefined;
  let focusedBefore: HTMLButtonElement | undefined;

  function controlOnAnyPage(date: DateStringValue): HTMLElement | undefined {
    const drawn = input.pages().map((page, column) => ({
      isOfPage: isSamePeriod(date, page, input.level()),
      control: controlIn(tables.get(column), date),
    }));
    const placed =
      drawn.find(({ isOfPage, control }) => isOfPage && control) ??
      drawn.find(({ control }) => control);
    return placed?.control;
  }

  function firstTabStop(): HTMLElement | undefined {
    const stops = input
      .pages()
      .map((_, column) =>
        tables.get(column)?.body.querySelector<HTMLElement>('[tabindex="0"]:enabled'),
      );
    return stops.find(Boolean) ?? undefined;
  }

  const firstPage = createMemo(() => periodStart(input.shown().date, input.level()));
  createRenderEffect(firstPage, () => {
    focusedBefore = [...tables.values()]
      .flatMap(({ body }) => [...body.querySelectorAll("button")])
      .find(isFocused);
    if (awaited?.from !== focusedBefore) awaited = undefined;
  });
  createEffect(firstPage, () => {
    const asked = awaited;
    const held = focusedBefore;
    awaited = undefined;
    focusedBefore = undefined;
    untrack(() => {
      if (asked !== undefined) controlOnAnyPage(asked.date)?.focus();
      if (held !== undefined && hasLostFocus(held)) firstTabStop()?.focus();
    });
  });

  return (column) => ({
    draw: (table) => {
      tables.set(column, table);
    },
    press: (event, from) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const keys = input.keys();
      const command = keys.commandOf(event, direction.dir() === "rtl");
      if (command === undefined) return;
      event.preventDefault();
      awaited = undefined;
      const move = keys.move({ date: from, column }, command, input.shown());
      if (move === undefined) return;
      if (move.turn === undefined) {
        controlIn(tables.get(move.column), move.date)?.focus();
        return;
      }
      awaited = { date: move.date, from: event.currentTarget };
      input.turn(move.turn.to);
    },
  });
}
