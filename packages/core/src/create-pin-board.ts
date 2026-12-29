import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, createMemo, createSignal, flush, latest, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { newestOf } from "#/src/newest-of.ts";
import { focusMoved, focusWithin, neverFocused, type PinFocus } from "#/src/pin-focus-states.ts";
import {
  completes,
  isFilled,
  type PinCells,
  pinCells,
  type PinStep,
  pinText,
} from "#/src/pin-input-states.ts";

export type PinCode = {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly length: number;
  readonly onChange?: (value: string) => void;
  readonly onComplete?: (value: string) => void;
};

export type PinInputs = readonly (HTMLInputElement | undefined)[];

export type PinBoard = {
  readonly cells: Accessor<PinCells>;
  readonly newest: () => PinCells;
  readonly code: Accessor<string>;
  readonly focusedIndex: Accessor<number>;
  readonly focus: () => PinFocus;
  readonly moved: (to: number) => void;
  readonly inputs: () => PinInputs;
  readonly show: (inputs: PinInputs) => () => void;
  readonly shortened: (length: number) => void;
  readonly take: (step: PinStep, beforeComplete?: () => void) => void;
};

const noInputs: PinInputs = [];

const ofLength = (length: number, cells: PinCells) =>
  cells.length === length ? cells : pinCells(length, pinText(cells));

export function createPinBoard(code: PinCode): PinBoard {
  let announced = false;
  let tellComplete: (() => void) | undefined;
  let inputs = noInputs;
  let focus = neverFocused;
  const [focusedIndex, showFocused] = createSignal(focus.now, { ownedWrite: true });
  const wholeLength = () => Math.max(0, Math.trunc(code.length));
  const [value, setValue] = createUncontrolled<PinCells>({
    value: () => (isGiven(code.value) ? pinCells(code.length, code.value) : undefined),
    defaultValue: () => pinCells(code.length, code.defaultValue),
    finalValue: [],
    onChange: (next) => {
      const onComplete = code.onComplete;
      const shown = newest();
      const asked = pinText(next);
      code.onChange?.(asked);
      const completed = completes(announced, shown, next);
      announced = isFilled(next);
      if (completed) tellComplete = () => onComplete?.(asked);
    },
  });
  const cells = createMemo(() => ofLength(wholeLength(), value()));
  const newest = (): PinCells => newestOf(cells, cells) ?? cells();
  const hold = (next: PinFocus) => {
    focus = next;
    showFocused(next.now);
  };
  return {
    cells,
    newest,
    code: createMemo(() => pinText(newest())),
    focusedIndex: () => latest(focusedIndex),
    focus: () => focus,
    moved: (to) => hold(focusMoved(focus, to)),
    inputs: () => inputs,
    show: (shown) => {
      inputs = shown;
      hold(
        focusMoved(
          focus,
          shown.findIndex((input) => input === document.activeElement),
        ),
      );
      return () => {
        if (inputs !== shown) return;
        inputs = noInputs;
        hold(focusWithin(focus, 0));
      };
    },
    shortened: (length) => hold(focusWithin(focus, length)),
    take: ({ cells: next, focus: to }, beforeComplete) => {
      const changed = next !== undefined && next !== untrack(newest);
      if (changed) setValue(next);
      if (to !== undefined) inputs[to]?.focus();
      if (changed || to !== undefined) flush();
      beforeComplete?.();
      const tell = tellComplete;
      tellComplete = undefined;
      tell?.();
    },
  };
}
