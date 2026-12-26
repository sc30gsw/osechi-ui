import { clampTime, onTwelveHours, type TimeFields } from "#/src/internal-time.ts";
import {
  type PasteOptions,
  pastedTime,
  readTimeFields,
  writeTimeFields,
} from "#/src/internal-time-fields.ts";

export type TimeField = keyof TimeFields;

export type HeldTime = {
  readonly fields: Readonly<TimeFields>;
  readonly text: string;
};

export type TimeStep = { readonly held: HeldTime; readonly tells?: string };

const empty = {
  fields: { hours: null, minutes: null, seconds: null, amPm: null },
  text: "",
} as const satisfies HeldTime;

export function heldTime(text: string, options: PasteOptions): HeldTime {
  const fields = readTimeFields(text, options);
  return { fields, text: writeTimeFields(fields, options) };
}

export function isHoldingAny(held: HeldTime): boolean {
  return Object.values(held.fields).some((field) => field !== null);
}

export function fieldsStep(
  held: HeldTime,
  fields: Readonly<TimeFields>,
  options: PasteOptions,
): TimeStep {
  const text = writeTimeFields(fields, options);
  const next = { fields, text };
  return text === "" && held.text === "" ? { held: next } : { held: next, tells: text };
}

export function clearStep(): TimeStep {
  return { held: empty, tells: "" };
}

export function presetStep(time: string, options: PasteOptions): TimeStep {
  return { held: heldTime(time, options), tells: time };
}

export function pasteStep(text: string, options: PasteOptions): TimeStep | undefined {
  const time = pastedTime(text, options);
  return time === null ? undefined : { held: heldTime(time, options), tells: time };
}

export function hoursLeftStep(held: HeldTime, options: PasteOptions): TimeStep | undefined {
  const isZeroOnTwelve = options.format === "12h" && held.fields.hours === 0;
  if (!isZeroOnTwelve) return undefined;
  return fieldsStep(
    held,
    {
      hours: onTwelveHours(0),
      minutes: held.fields.minutes,
      seconds: held.fields.seconds,
      amPm: held.fields.amPm,
    },
    options,
  );
}

export function leftStep(held: HeldTime, options: PasteOptions): TimeStep | undefined {
  if (held.text === "" || (!options.min && !options.max)) return undefined;
  const time = clampTime(held.text, options);
  return time === held.text ? undefined : presetStep(time, options);
}
