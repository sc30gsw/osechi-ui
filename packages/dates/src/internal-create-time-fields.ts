import { createSignal, flush, latest, untrack } from "solid-js";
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
import {
  hoursInNotation,
  type TimeOptions,
  type TimeNotation,
  writeTimeFields,
} from "#/src/internal-time-fields.ts";

type TimeFieldsProps = {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (value: string) => void;
};

type ShownTime = HeldTime & {
  readonly given: string | undefined;
  readonly notation: TimeNotation;
};

export function createTimeFields(props: TimeFieldsProps, options: () => TimeOptions) {
  const elements: Partial<Record<TimeField, HTMLElement>> = {};
  const [held, setHeld] = createSignal<ShownTime>((shown) => {
    const given = props.value;
    const now = options();
    const from = { given, notation: { format: now.format, amPmLabels: now.amPmLabels } };
    if (shown === undefined) {
      return { ...heldTime(given || untrack(() => props.defaultValue) || "", now), ...from };
    }
    const isAsked = given !== undefined && given !== shown.given && given !== shown.text;
    if (isAsked) return { ...heldTime(given, now), ...from };
    const fields = { ...shown.fields, ...hoursInNotation(shown.fields, shown.notation, now) };
    return { fields, text: writeTimeFields(fields, now), ...from };
  });
  const focus = (field: TimeField) => elements[field]?.focus();
  const take = (step: TimeStep | undefined, shows: () => void = () => {}) => {
    if (step === undefined) return;
    setHeld((shown) => ({ ...shown, ...step.held }));
    shows();
    if (step.tells !== undefined) untrack(() => props.onChange)?.(step.tells);
    shows();
  };
  const show = (step: TimeStep | undefined) => take(step, flush);
  const now = () => untrack(options);
  const shown = () => untrack(() => latest(held));
  return {
    fields: () => latest(held).fields,
    text: () => latest(held).text,
    isHoldingAny: () => isHoldingAny(latest(held)),
    focus,
    adopt: (field: TimeField) => (element: HTMLElement) => {
      elements[field] = element;
    },
    set: <Field extends TimeField>(field: Field, value: TimeFields[Field]) =>
      show(fieldsStep(shown(), { ...shown().fields, [field]: value }, now())),
    choose: (time: string) => show(presetStep(time, now())),
    clear: () => {
      show(clearStep());
      focus("hours");
    },
    paste: (text: string) => show(pasteStep(text, now())),
    leaveTheHours: () => take(hoursLeftStep(shown(), now())),
    leave: () => take(leftStep(shown(), now())),
  };
}
