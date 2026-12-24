import { createUncontrolled } from "@osechi/primitives";
import { createEffect, createMemo, flush, onCleanup, onSettled } from "solid-js";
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

const ofLength = (length: number, cells: PinCells) =>
  cells.length === Math.max(0, length) ? cells : pinCells(length, pinText(cells));

export function createPinCells(props: PinCellsProps) {
  const [value, setValue] = createUncontrolled<PinCells>({
    value: () => (isGiven(props.value) ? pinCells(props.length, props.value) : undefined),
    defaultValue: () => pinCells(props.length, props.defaultValue),
    finalValue: [],
    onChange: (next) => {
      const shown = cells();
      const code = pinText(next);
      props.onChange?.(code);
      const completed = completes(announced, shown, next);
      announced = isFilled(next);
      if (completed) props.onComplete?.(code);
    },
  });
  const cells = createMemo(() => ofLength(props.length, value()));
  const rules = (): PinRules => ({
    type: props.type,
    manageFocus: props.manageFocus,
    readOnly: props.readOnly === true,
    digitKeysOnly: props.inputMode === "numeric",
  });
  const inputs: HTMLInputElement[] = [];
  let typedEarly = false;
  let announced = false;
  let movesFocus = false;
  let serverRendered = false;
  let left = false;
  onCleanup(() => {
    left = true;
  });
  const show = (shown: PinCells) => {
    for (const [index, element] of inputs.entries()) {
      const cell = shown[index];
      if (cell === undefined) continue;
      if (element.defaultValue !== cell) element.defaultValue = cell;
      if (element.value !== cell) element.value = cell;
    }
  };
  const take = ({ cells: next, focus }: PinStep) => {
    if (next !== undefined) {
      setValue(next);
      flush();
    }
    if (focus !== undefined) {
      movesFocus = true;
      inputs[focus]?.focus();
      movesFocus = false;
    }
    setTimeout(() => {
      if (!left) show(cells());
    });
  };
  const adopt = (element: HTMLInputElement, index: number) => {
    inputs[index] = element;
    if (element.isConnected) serverRendered = true;
    if (element.value !== element.defaultValue) typedEarly = true;
    if (index === 0) giveRef(props.ref, element);
  };
  const readTypedEarly = () => {
    typedEarly = false;
    const step = pasteStep(cells(), inputs.map(({ value: text }) => text).join(""), rules());
    const typing = inputs.some((element) => element === document.activeElement);
    take(typing && props.manageFocus ? step : { cells: step.cells });
  };
  createEffect(cells, (shown) => {
    if (!typedEarly) show(shown);
  });
  onSettled(() => {
    setTimeout(() => {
      if (left) return;
      if (typedEarly) readTypedEarly();
      if (props.autoFocus && !serverRendered) inputs[0]?.focus();
    });
  });
  const eventsOf = (index: number) => {
    const typed = (text: string, composing: boolean) => {
      const step = typedStep(cells(), index, text, rules(), composing);
      if (step !== undefined) take(step);
    };
    return {
      onText: typed,
      onComposed: (text: string) => {
        if (!movesFocus && text !== cells()[index]) typed(text, false);
      },
      onKey: (event: KeyboardEvent) => {
        if (event.isComposing) return;
        const step = keyStep(cells(), index, event, rules());
        if (step === undefined) return;
        event.preventDefault();
        take(step);
      },
      onPasted: (text: string) => take(pasteStep(cells(), text, rules())),
    };
  };
  return { cells, adopt, eventsOf };
}
