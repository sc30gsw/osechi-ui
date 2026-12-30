import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, createMemo, createSignal, flush, latest, onFlush, untrack } from "solid-js";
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
  readonly taken: () => PinCells;
  readonly code: Accessor<string>;
  readonly focusedIndex: Accessor<number>;
  readonly focus: () => PinFocus;
  readonly moved: (to: number) => void;
  readonly inputs: () => PinInputs;
  readonly connect: (inputs: PinInputs, readEarly: () => void) => void;
  readonly readEarly: () => void;
  readonly show: (inputs: PinInputs, readEarly: () => void) => () => void;
  readonly shortened: (length: number) => void;
  readonly take: (step: PinStep, beforeComplete: () => void) => void;
  readonly ask: (step: PinStep, beforeComplete?: () => void) => void;
};

const noInputs: PinInputs = [];

const ofLength = (length: number, cells: PinCells) =>
  cells.length === length ? cells : pinCells(length, pinText(cells));

export function createPinBoard(code: PinCode): PinBoard {
  let announced = false;
  let tellComplete: (() => void) | undefined;
  let asked: PinCells | undefined;
  let before: PinCells = [];
  let inputs = noInputs;
  let readEarly = () => {};
  let focus = neverFocused;
  const [focusedIndex, showFocused] = createSignal(focus.now, { ownedWrite: true });
  const wholeLength = () => Math.max(0, Math.trunc(code.length));
  const [value, setValue] = createUncontrolled<PinCells>({
    value: () => (isGiven(code.value) ? pinCells(code.length, code.value) : undefined),
    defaultValue: () => pinCells(code.length, code.defaultValue),
    finalValue: [],
    onChange: (next) => {
      const onComplete = code.onComplete;
      const text = pinText(next);
      const completed = completes(announced, before, next) || tellComplete !== undefined;
      announced = isFilled(next);
      tellComplete = completed && announced ? () => onComplete?.(text) : undefined;
      code.onChange?.(text);
    },
  });
  const cells = createMemo(() => ofLength(wholeLength(), value()));
  const taken = (): PinCells => newestOf(cells, cells) ?? cells();
  const newest = () => asked ?? taken();
  const askFor = (next: PinCells) => {
    before = untrack(newest);
    asked = next;
    const wasAnnounced = announced;
    try {
      setValue(next);
    } catch (error) {
      asked = undefined;
      announced = wasAnnounced;
      tellComplete = undefined;
      throw error;
    }
  };
  const hold = (next: PinFocus) => {
    focus = next;
    showFocused(next.now);
  };
  const connect = (shown: PinInputs, early: () => void) => {
    inputs = shown;
    readEarly = early;
  };
  const settle = (beforeComplete?: () => void) => {
    beforeComplete?.();
    const tell = tellComplete;
    tellComplete = undefined;
    tell?.();
  };
  return {
    cells,
    newest,
    taken,
    code: createMemo(() => pinText(taken())),
    focusedIndex: () => latest(focusedIndex),
    focus: () => focus,
    moved: (to) => hold(focusMoved(focus, to)),
    inputs: () => inputs,
    connect,
    readEarly: () => readEarly(),
    show: (shown, early) => {
      connect(shown, early);
      hold(
        focusMoved(
          focus,
          shown.findIndex((input) => input === document.activeElement),
        ),
      );
      return () => {
        if (inputs !== shown) return;
        connect(noInputs, () => {});
        hold(focusWithin(focus, 0));
      };
    },
    shortened: (length) => hold(focusWithin(focus, length)),
    take: ({ cells: next, focus: to }, beforeComplete) => {
      const changed = next !== undefined && next !== untrack(newest);
      if (changed) askFor(next);
      if (to !== undefined) inputs[to]?.focus();
      if (changed || asked !== undefined) {
        flush();
        asked = undefined;
      }
      settle(beforeComplete);
    },
    ask: ({ cells: next, focus: to }, beforeComplete) => {
      if (next !== undefined) askFor(next);
      if (to !== undefined) inputs[to]?.focus();
      onFlush(() => {
        asked = undefined;
        settle(beforeComplete);
      });
    },
  };
}
