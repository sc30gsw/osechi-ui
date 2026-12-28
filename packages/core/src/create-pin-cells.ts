import { createUncontrolled } from "@osechi/primitives";
import { createMemo, flush } from "solid-js";
import { createPinFields, type TypedText } from "#/src/create-pin-fields.ts";
import { isGiven } from "#/src/is-given.ts";
import { newestOf } from "#/src/newest-of.ts";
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
import { typedEarlyStep } from "#/src/typed-early-step.ts";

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
  cells.length === length ? cells : pinCells(length, pinText(cells));

export function createPinCells(props: PinCellsProps) {
  const wholeLength = () => Math.max(0, Math.trunc(props.length));
  const [value, setValue] = createUncontrolled<PinCells>({
    value: () => (isGiven(props.value) ? pinCells(props.length, props.value) : undefined),
    defaultValue: () => pinCells(props.length, props.defaultValue),
    finalValue: [],
    onChange: (next) => {
      const onComplete = props.onComplete;
      const shown = newest();
      const asked = pinText(next);
      props.onChange?.(asked);
      const completed = completes(announced, shown, next);
      announced = isFilled(next);
      if (completed) tellComplete = () => onComplete?.(asked);
    },
  });
  const cells = createMemo(() => ofLength(wholeLength(), value()));
  const count = createMemo(() => cells().length);
  const newest = (): PinCells => newestOf(cells, cells) ?? cells();
  const code = createMemo(() => pinText(newest()));
  const rules = (): PinRules => ({
    type: props.type,
    manageFocus: props.manageFocus,
    readOnly: props.readOnly === true,
    digitKeysOnly: props.inputMode === "numeric",
  });
  let announced = false;
  let tellComplete: (() => void) | undefined;
  const fields = createPinFields(props, {
    onPage: cells,
    newest,
    onTypedEarly: (early, focused) => take(typedEarlyStep(newest(), early, focused, rules())),
  });
  const take = ({ cells: next, focus }: PinStep) => {
    const changed = next !== undefined && next !== newest();
    if (changed) setValue(next);
    if (focus !== undefined) fields.focus(focus);
    if (changed) flush();
    fields.showSoon();
    const tell = tellComplete;
    tellComplete = undefined;
    tell?.();
  };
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
    };
  };
  return { cells, count, code, adopt: fields.adopt, eventsOf };
}
