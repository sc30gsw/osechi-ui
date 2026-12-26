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
  const onThePage = (): ShownTime => {
    const newest = latest(held);
    const notation = options();
    const fields = {
      ...newest.fields,
      ...hoursInNotation(newest.fields, newest.notation, notation),
    };
    return { ...newest, fields, text: writeTimeFields(fields, notation), notation };
  };
  const take = (step: TimeStep | undefined, settle?: () => void) => {
    if (step === undefined) return;
    const { given, notation } = shown();
    setHeld({ ...step.held, given, notation });
    settle?.();
    if (step.tells !== undefined) untrack(() => props.onChange)?.(step.tells);
    settle?.();
  };
  const takeNow = (step: TimeStep | undefined) => take(step, flush);
  const now = () => untrack(options);
  const shown = () => untrack(onThePage);
  return {
    fields: () => onThePage().fields,
    text: () => onThePage().text,
    isHoldingAny: () => isHoldingAny(onThePage()),
    focus,
    adopt: (field: TimeField) => (element: HTMLElement) => {
      elements[field] = element;
    },
    set: <Field extends TimeField>(field: Field, value: TimeFields[Field]) =>
      takeNow(fieldsStep(shown(), { ...shown().fields, [field]: value }, now())),
    choose: (time: string) => takeNow(presetStep(time, now())),
    clear: () => {
      takeNow(clearStep());
      focus("hours");
    },
    paste: (text: string) => takeNow(pasteStep(text, now())),
    leaveTheHours: () => take(hoursLeftStep(shown(), now())),
    leave: () => take(leftStep(shown(), now())),
  };
}
