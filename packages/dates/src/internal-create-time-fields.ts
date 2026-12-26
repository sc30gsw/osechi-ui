import { createSignal, flush, untrack } from "solid-js";
import {
  clearStep,
  fieldsStep,
  type HeldTime,
  heldTime,
  hoursLeftStep,
  isHoldingAny,
  leftStep,
  pasteStep,
  presetStep,
  type TimeField,
  type TimeStep,
} from "#/src/internal-time-picker.ts";
import type { TimeFields } from "#/src/internal-time.ts";
import { type PasteOptions, writeTimeFields } from "#/src/internal-time-fields.ts";

type TimeFieldsProps = {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (value: string) => void;
};

type FromTheApp = HeldTime & {
  readonly given: string | undefined;
  readonly format: PasteOptions["format"];
};

export function createTimeFields(props: TimeFieldsProps, options: () => PasteOptions) {
  const elements: Partial<Record<TimeField, HTMLElement>> = {};
  const [held, setHeld] = createSignal<FromTheApp>((shown) => {
    const given = props.value;
    const now = options();
    const from = { given, format: now.format };
    if (shown === undefined) {
      return { ...heldTime(given || untrack(() => props.defaultValue) || "", now), ...from };
    }
    const isAsked = given !== undefined && given !== shown.given && given !== shown.text;
    if (isAsked || now.format !== shown.format) {
      return { ...heldTime(given ?? shown.text, now), ...from };
    }
    return { ...shown, ...from, text: writeTimeFields(shown.fields, now) };
  });
  const focus = (field: TimeField) => elements[field]?.focus();
  const take = (step: TimeStep | undefined) => {
    if (step === undefined) return;
    setHeld((shown) => ({ ...shown, ...step.held }));
    flush();
    if (step.tells !== undefined) untrack(() => props.onChange)?.(step.tells);
    flush();
  };
  const now = () => untrack(options);
  const shown = () => untrack(held);
  return {
    fields: () => held().fields,
    text: () => held().text,
    isHoldingAny: () => isHoldingAny(held()),
    focus,
    adopt: (field: TimeField) => (element: HTMLElement) => {
      elements[field] = element;
    },
    set: <Field extends TimeField>(field: Field, value: TimeFields[Field]) =>
      take(fieldsStep(shown(), { ...shown().fields, [field]: value }, now())),
    choose: (time: string) => take(presetStep(time, now())),
    clear: () => {
      take(clearStep());
      focus("hours");
    },
    paste: (text: string) => take(pasteStep(text, now())),
    leaveTheHours: () => take(hoursLeftStep(shown(), now())),
    leave: () => take(leftStep(shown(), now())),
  };
}
