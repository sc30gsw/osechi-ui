import type { Accessor } from "solid-js";
import type { PinBoard } from "#/src/create-pin-board.ts";
import { createPinFields, type TypedText } from "#/src/create-pin-fields.ts";
import { neverFocused } from "#/src/pin-focus-states.ts";
import {
  keyStep,
  pasteStep,
  pinCells,
  type PinRules,
  type PinStep,
  type PinType,
  typedStep,
} from "#/src/pin-input-states.ts";
import { typedEarlyStep } from "#/src/typed-early-step.ts";

type PinCellsProps = {
  readonly type: PinType;
  readonly manageFocus: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly inputMode?: string;
  readonly ref?: unknown;
};

export function createPinCells(props: PinCellsProps, board: Accessor<PinBoard>) {
  const cells = () => board().cells();
  const newest = () => board().newest();
  const rules = (): PinRules => ({
    type: props.type,
    manageFocus: props.manageFocus,
    readOnly: props.readOnly === true,
    digitKeysOnly: props.inputMode === "numeric",
  });
  const fields = createPinFields(props, {
    board,
    onTypedEarly: (early, focused) =>
      board().ask(typedEarlyStep(newest(), early, focused, rules()), fields.showSoon),
  });
  const take = (step: PinStep) => board().take(step, fields.showSoon);
  const isLast = (index: number) => index >= Math.min(cells().length, newest().length) - 1;
  const eventsOf = (index: number) => {
    const lastComposed = (text: string) => {
      const keepsTheFocus = !props.manageFocus || isLast(index);
      return keepsTheFocus && text.length > 2 ? text.slice(-1) : text;
    };
    const typed = (text: string, composing: boolean) => {
      const step = typedStep(newest(), index, text, rules(), composing);
      fields.composes(
        composing ? { index, asked: step === undefined ? undefined : text } : undefined,
      );
      if (step !== undefined) take(step);
    };
    return {
      onText: (typedText: TypedText) => {
        const { text, composing } = typedText;
        if (fields.hears(index, typedText)) typed(composing ? lastComposed(text) : text, composing);
      },
      onComposed: (text: string) => {
        const last = lastComposed(text);
        const asked = fields.endsComposing(index, text);
        const shown = newest()[index] ?? "";
        if (last === asked || last === shown) fields.showSoon();
        else typed(last === text ? text : `${shown}${last}`, false);
      },
      onKey: (event: KeyboardEvent) => {
        if (event.isComposing) return;
        fields.catchUp();
        const step = keyStep(newest(), index, event, rules());
        if (step === undefined) return;
        event.preventDefault();
        take(step);
      },
      onPasted: (text: string) => take(pasteStep(newest(), text, rules())),
      onFocused: (focused: boolean) => board().moved(focused ? index : neverFocused.now),
      onElement: (element: HTMLInputElement) => fields.adopt(element, index),
    };
  };
  const isOff = () => props.disabled === true || props.readOnly === true;
  const enter = (text: string) => {
    if (isOff() || board().inputs()[0]?.matches(":disabled")) return false;
    if (text.length > cells().length) return false;
    fields.catchUp();
    const next = text === "" ? pinCells(cells().length) : pasteStep(newest(), text, rules()).cells;
    if (next !== undefined) take({ cells: next });
    return next !== undefined;
  };
  return { eventsOf, isOff, enter };
}
