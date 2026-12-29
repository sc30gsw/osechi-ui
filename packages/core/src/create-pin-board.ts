import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, createMemo, createSignal, flush, latest, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { newestOf } from "#/src/newest-of.ts";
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
  readonly focused: { readonly now: number; readonly last: number };
  readonly setFocused: (index: number) => void;
  readonly inputs: () => PinInputs;
  readonly show: (inputs: PinInputs) => () => void;
  readonly take: (step: PinStep, beforeComplete?: () => void) => void;
};

const nowhere = -1;
const noInputs: PinInputs = [];

const ofLength = (length: number, cells: PinCells) =>
  cells.length === length ? cells : pinCells(length, pinText(cells));

export function createPinBoard(code: PinCode): PinBoard {
  let announced = false;
  let tellComplete: (() => void) | undefined;
  let inputs = noInputs;
  const focused = { now: nowhere, last: nowhere };
  const [focusedIndex, showFocused] = createSignal(nowhere, { ownedWrite: true });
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
  const setFocused = (index: number) => {
    focused.now = index;
    if (index !== nowhere) focused.last = index;
    showFocused(index);
  };
  return {
    cells,
    newest,
    code: createMemo(() => pinText(newest())),
    focusedIndex: () => latest(focusedIndex),
    focused,
    setFocused,
    inputs: () => inputs,
    show: (shown) => {
      inputs = shown;
      return () => {
        if (inputs !== shown) return;
        inputs = noInputs;
        setFocused(nowhere);
      };
    },
    take: ({ cells: next, focus }, beforeComplete) => {
      const changed = next !== undefined && next !== untrack(newest);
      if (changed) setValue(next);
      if (focus !== undefined) inputs[focus]?.focus();
      if (changed || focus !== undefined) flush();
      beforeComplete?.();
      const tell = tellComplete;
      tellComplete = undefined;
      tell?.();
    },
  };
}
