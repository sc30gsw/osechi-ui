import { type Accessor, createEffect, onSettled, untrack } from "solid-js";
import type { CalendarPage } from "#/src/internal-calendar.ts";
import { focusAfterLevel } from "#/src/internal-calendar-levels.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";

export type AwaitedFocus = {
  readonly from: HTMLElement;
  readonly find: () => HTMLElement | undefined;
};

type HeldFocus = {
  readonly control: HTMLElement;
  readonly column: number | undefined;
};

type CalendarFocus = {
  readonly draw: (root: HTMLElement) => void;
  readonly enter: () => void;
  readonly leave: () => void;
  readonly wait: (awaited: AwaitedFocus | undefined) => void;
};

type RootOfTheCalendar = Node & Partial<Pick<DocumentOrShadowRoot, "activeElement">>;

const keptFocus = ":focus:not(:disabled, [data-hidden])";

function hasFocusElsewhere(calendar: HTMLElement): boolean {
  const { activeElement: focused = null } = calendar.getRootNode() as RootOfTheCalendar;
  return focused !== null && focused !== calendar.ownerDocument.body && !calendar.contains(focused);
}

export function createCalendarFocus(
  page: Accessor<CalendarPage>,
  isStatic: Accessor<boolean | undefined>,
): CalendarFocus {
  let calendar: HTMLElement | undefined;
  let held: HeldFocus | undefined;
  let awaited: AwaitedFocus | undefined;

  const labels = () => [
    ...(calendar?.querySelectorAll<HTMLElement>("button[data-level-control]") ?? []),
  ];
  const focusGrid = () => {
    const stop =
      calendar?.querySelector<HTMLElement>('table [tabindex="0"]:not(:disabled)') ??
      calendar?.querySelector<HTMLElement>("button[data-direction]:not(:disabled)") ??
      labels().at(0);
    stop?.focus({ preventScroll: true });
  };
  const enter = () => {
    const control = calendar?.querySelector<HTMLElement>(":focus");
    if (!control) return;
    const column = labels().indexOf(control);
    held = {
      control,
      column: column === -1 ? undefined : column,
    };
  };
  const leave = () => {
    const left = held;
    queueMicrotask(() => {
      if (held === left && left?.control.isConnected && !left.control.matches(":focus")) {
        held = undefined;
      }
    });
  };

  onSettled(enter);
  createEffect(page, (shown, before) => {
    if (before === undefined || calendar === undefined) return;
    const isSameLevel = shown.level === before.level;
    const isTurned = !isSameLevel || !isSamePeriod(shown.date, before.date, shown.level);
    const asked = isTurned ? awaited : undefined;
    if (isTurned) awaited = undefined;
    if (held === undefined || untrack(isStatic) || hasFocusElsewhere(calendar)) return;
    if (!isSameLevel) {
      const target = focusAfterLevel(held.column, labels().length);
      if (target.on === "grid") focusGrid();
      else labels()[target.column].focus({ preventScroll: true });
      return;
    }
    const { control } = held;
    if (asked?.from === control) untrack(asked.find)?.focus();
    const isLost = !control.isConnected || control.matches(":disabled, [data-hidden]");
    if (isLost && calendar.querySelector(keptFocus) === null) focusGrid();
  });

  return {
    draw: (root) => {
      calendar = root;
    },
    enter,
    leave,
    wait: (next) => {
      awaited = next;
    },
  };
}
