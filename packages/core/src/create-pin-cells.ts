import { createUncontrolled } from "@osechi/primitives";
import { createEffect, createMemo, flush, latest, onCleanup, onSettled, untrack } from "solid-js";
import { giveRef } from "#/src/give-ref.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  completes,
  isFilled,
  keyStep,
  pasteStep,
  type PinCells,
  pinCells,
  type PinRules,
  type PinStep,
  pinText,
  type PinType,
  typedEarlyStep,
  typedStep,
} from "#/src/pin-input-states.ts";

type PinCellsProps = {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly length: number;
  readonly type: PinType;
  readonly manageFocus: boolean;
  readonly readOnly?: boolean;
  readonly autoFocus?: boolean;
  readonly inputMode?: string;
  readonly onChange?: (value: string) => void;
  readonly onComplete?: (value: string) => void;
  readonly ref?: unknown;
};

export type TypedText = {
  readonly text: string;
  readonly composing: boolean;
  readonly at: number;
};

const ofLength = (length: number, cells: PinCells) =>
  cells.length === Math.max(0, length) ? cells : pinCells(length, pinText(cells));

export function createPinCells(props: PinCellsProps) {
  const [value, setValue] = createUncontrolled<PinCells>({
    value: () => (isGiven(props.value) ? pinCells(props.length, props.value) : undefined),
    defaultValue: () => pinCells(props.length, props.defaultValue),
    finalValue: [],
    onChange: (next) => {
      const shown = newest();
      const asked = pinText(next);
      props.onChange?.(asked);
      const completed = completes(announced, shown, next);
      announced = isFilled(next);
      if (completed) props.onComplete?.(asked);
    },
  });
  const cells = createMemo(() => ofLength(props.length, value()));
  const newest = (): PinCells => {
    try {
      return latest(cells);
    } catch {
      return cells();
    }
  };
  const code = createMemo(() => pinText(newest()));
  const rules = (): PinRules => ({
    type: props.type,
    manageFocus: props.manageFocus,
    readOnly: props.readOnly === true,
    digitKeysOnly: props.inputMode === "numeric",
  });
  const inputs: HTMLInputElement[] = [];
  let textReadAt = -Infinity;
  let announced = false;
  let movesFocus = false;
  let left = false;
  onCleanup(() => {
    left = true;
  });
  const show = (shown: PinCells) => {
    for (const [index, element] of inputs.entries()) {
      const cell = shown[index];
      if (cell === undefined) continue;
      if (element.value !== cell) element.value = cell;
      if (element.defaultValue !== cell) element.defaultValue = cell;
    }
  };
  const take = ({ cells: next, focus }: PinStep) => {
    if (next !== undefined) setValue(next);
    if (focus !== undefined) {
      movesFocus = true;
      inputs[focus]?.focus();
      movesFocus = false;
    }
    if (next !== undefined) flush();
    setTimeout(() => {
      if (!left) show(newest());
    });
  };
  const adopt = (element: HTMLInputElement, index: number) => {
    inputs[index] = element;
    if (element.isConnected) textReadAt = Infinity;
    if (index === 0) giveRef(props.ref, element);
  };
  const readTypedEarly = () => {
    textReadAt = performance.now();
    const early = inputs.map(({ value: text, defaultValue }) => ({ text, given: defaultValue }));
    const focused = inputs.findIndex((element) => element === document.activeElement);
    take(typedEarlyStep(newest(), early, focused, rules()));
  };
  createEffect(cells, () => {
    if (textReadAt !== Infinity) show(untrack(newest));
  });
  onSettled(() => {
    setTimeout(() => {
      if (left) return;
      if (textReadAt === Infinity) readTypedEarly();
      else if (props.autoFocus && textReadAt === -Infinity) inputs[0]?.focus();
    });
  });
  const eventsOf = (index: number) => {
    const typed = (text: string, composing: boolean) => {
      const step = typedStep(newest(), index, text, rules(), composing);
      if (step !== undefined) take(step);
    };
    return {
      onText: ({ text, composing, at }: TypedText) => {
        if (at >= textReadAt) typed(text, composing);
      },
      onComposed: (text: string) => {
        if (!movesFocus && text !== newest()[index]) typed(text, false);
      },
      onKey: (event: KeyboardEvent) => {
        if (event.isComposing) return;
        const step = keyStep(newest(), index, event, rules());
        if (step === undefined) return;
        event.preventDefault();
        take(step);
      },
      onPasted: (text: string) => take(pasteStep(newest(), text, rules())),
    };
  };
  return { cells, code, adopt, eventsOf };
}
