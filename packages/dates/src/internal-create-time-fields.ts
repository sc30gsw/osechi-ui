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
  readonly told: string | undefined;
  readonly notation: TimeNotation;
};

function shownIn(shown: ShownTime, notation: TimeOptions): ShownTime {
  const hours = hoursInNotation(shown.fields, shown.notation, notation);
  const fields = { ...shown.fields, ...hours };
  return { ...shown, fields, text: writeTimeFields(fields, notation), notation };
}

function isEcho(given: string | undefined, shown: ShownTime, now: TimeOptions): boolean {
  if (given === undefined || given === shown.given) return true;
  return given === shown.told && (given === "") === (shownIn(shown, now).text === "");
}

export function createTimeFields(props: TimeFieldsProps, options: () => TimeOptions) {
  const elements: Partial<Record<TimeField, HTMLElement>> = {};
  const [held, setHeld] = createSignal<ShownTime>((shown) => {
    const given = props.value;
    const now = options();
    if (shown !== undefined && isEcho(given, shown, now)) return { ...shown, given };
    const asked = given || (shown === undefined && untrack(() => props.defaultValue)) || "";
    const notation = { format: now.format, amPmLabels: now.amPmLabels };
    return { ...heldTime(asked, now), given, told: given, notation };
  });
  const focus = (field: TimeField) => elements[field]?.focus();
  const onThePage = () => shownIn(latest(held), options());
  const take = (step: TimeStep | undefined, settle?: () => void) => {
    if (step === undefined) return;
    const { given, told, notation } = shown();
    setHeld({ ...step.held, given, told: step.tells ?? told, notation });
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
