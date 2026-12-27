import { rowReachedBy, tabStopOf } from "#/packages/data-grid/src/internal-row-focus-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { numberIn, numbersIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DataGridRowFocus";
const none = 0;
const rows = [1, 2, 3, 4] as const;
const moves = ["ArrowDown", "ArrowUp", "Home", "End"] as const;

type Kernel = { rowReachedBy: typeof rowReachedBy; tabStopOf: typeof tabStopOf };

export function rowFocusStop(vars: Vars, code: Kernel = { rowReachedBy, tabStopOf }): number {
  const held = numberIn(vars.held, where);
  const shown = numbersIn(vars.shown, where).map(String);
  return Number(code.tabStopOf(shown, held === none ? undefined : `${held}`) ?? none);
}

export function rowFocusSuccessors(vars: Vars, code?: Kernel): Successor[] {
  const shown = numbersIn(vars.shown, where);
  const focus = numberIn(vars.focus, where);
  const step = (label: string, changed: Vars): Successor => {
    const to = { ...vars, ...changed };
    return { label, to: { ...to, tabStop: rowFocusStop(to, code) } };
  };
  const goTo = (label: string, row: number) => step(label, { focus: row, held: row });
  const show = (label: string, next: readonly number[]) =>
    step(label, { shown: [...next], focus: next.includes(focus) ? focus : none });
  const reached = (key: string) =>
    Number((code?.rowReachedBy ?? rowReachedBy)(key, `${focus}`, shown.map(String)));
  const presses =
    focus === none
      ? []
      : [
          ...moves.map((key) => goTo(`press_${key}`, reached(key))),
          step("press_Escape", { focus: none }),
        ];
  return [
    ...presses,
    ...shown.filter((row) => row !== focus).map((row) => goTo(`focusOn_${row}`, row)),
    ...rows.map((row) =>
      show(
        `switch_${row}`,
        rows.filter((each) => shown.includes(each) !== (each === row)),
      ),
    ),
    show(
      "turnPage",
      rows.filter((row) => !shown.includes(row)),
    ),
  ];
}
