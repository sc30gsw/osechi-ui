import { type Accessor, createEffect, onCleanup, onSettled, untrack } from "solid-js";
import { giveRef } from "#/src/give-ref.ts";
import type { PinBoard } from "#/src/create-pin-board.ts";
import type { EarlyText } from "#/src/typed-early-step.ts";

export type TypedText = {
  readonly text: string;
  readonly composing: boolean;
  readonly at: number;
};

type PinFieldsProps = {
  readonly autoFocus?: boolean;
  readonly ref?: unknown;
};

type PinFieldsCode = {
  readonly board: Accessor<PinBoard>;
  readonly onTypedEarly: (early: readonly EarlyText[], focused: number) => void;
};

type Composed = { readonly index: number; readonly asked: string | undefined };

type Ended = { readonly index: number; readonly text: string };

const beforeAnyEvent = -Infinity;
const untilTheTextIsRead = Infinity;

export function createPinFields(props: PinFieldsProps, code: PinFieldsCode) {
  const inputs: HTMLInputElement[] = [];
  let hearsFrom = beforeAnyEvent;
  let composed: Composed | undefined;
  let justEnded: Ended | undefined;
  let owed: ReturnType<typeof setTimeout> | undefined;
  let left = false;
  onCleanup(() => {
    left = true;
  });
  const show = () => {
    clearTimeout(owed);
    owed = undefined;
    if (left) return;
    const cells = code.board().taken();
    for (const [index, element] of inputs.entries()) {
      const cell = cells[index];
      if (cell === undefined || index === composed?.index) continue;
      if (element.value !== cell) {
        element.value = cell;
        if (index === justEnded?.index) justEnded = { index, text: cell };
      }
      if (element.defaultValue !== cell) element.defaultValue = cell;
    }
  };
  const hasFocus = () => inputs.some((element) => element === document.activeElement);
  const readTypedEarly = () => {
    hearsFrom = performance.now();
    code.onTypedEarly(
      inputs.map(({ value: text, defaultValue: given }) => ({ text, given })),
      inputs.findIndex((element) => element === document.activeElement),
    );
  };
  const readEarly = () => {
    if (hearsFrom === untilTheTextIsRead) readTypedEarly();
  };
  createEffect(code.board, (board) => board.show(inputs, readEarly));
  createEffect(
    () => ({ board: code.board(), cells: code.board().cells() }),
    ({ board, cells: { length } }) => {
      inputs.splice(length);
      board.shortened(length);
      if (hearsFrom !== untilTheTextIsRead) untrack(show);
    },
  );
  onSettled(() => {
    setTimeout(() => {
      if (left) return;
      if (hearsFrom === untilTheTextIsRead) readTypedEarly();
      else if (props.autoFocus && hearsFrom === beforeAnyEvent && !hasFocus()) inputs[0]?.focus();
    });
  });
  return {
    adopt: (element: HTMLInputElement, index: number) => {
      inputs[index] = element;
      untrack(code.board).connect(inputs, readEarly);
      if (element.isConnected) hearsFrom = untilTheTextIsRead;
      if (index === 0) giveRef(props.ref, element);
    },
    showSoon: () => {
      clearTimeout(owed);
      owed = setTimeout(show);
    },
    catchUp: () => {
      readEarly();
      if (owed !== undefined) show();
    },
    hears: (index: number, { text, composing, at }: TypedText) =>
      at >= hearsFrom && (composing || justEnded?.index !== index || justEnded.text !== text),
    composes: (text: Composed | undefined) => {
      composed = text;
    },
    endsComposing: (index: number, text: string) => {
      const asked = composed?.asked;
      composed = undefined;
      justEnded = { index, text };
      setTimeout(() => {
        justEnded = undefined;
      });
      return asked;
    },
  };
}
