import { clampTime, onTwelveHours } from "#/src/internal-time.ts";
import {
  changedFields,
  noFields,
  pastedTime,
  readTimeFields,
  type TimeFields,
  type TimeSettings,
  writeTimeFields,
} from "#/src/internal-time-fields.ts";
import { isPresetOutside } from "#/src/internal-time-limits.ts";
import type { TimePickerPasteSplit } from "#/src/types.ts";

export type TimeStep = { readonly fields: TimeFields; readonly tells?: string };

export function timeWithin(text: string, settings: TimeSettings): string | null {
  if (text === "") return "";
  const isPastTheDay = settings.type === "time" && Number.parseInt(text, 10) > 23;
  const fields = readTimeFields(text, settings);
  const time = writeTimeFields({ ...fields, seconds: fields.seconds ?? 0 }, settings);
  return isPastTheDay || time === "" || isPresetOutside(time, settings) ? null : time;
}

export function isHoldingAny(fields: TimeFields): boolean {
  return Object.values(fields).some((field) => field !== null);
}

export function timeStep(text: string, settings: TimeSettings): TimeStep {
  const fields = readTimeFields(text, settings);
  return { fields, tells: writeTimeFields(fields, settings) };
}

export function fieldsStep(
  before: TimeFields,
  change: Partial<TimeFields>,
  settings: TimeSettings,
): TimeStep {
  const fields = changedFields(before, change);
  const tells = writeTimeFields(fields, settings);
  const isStillNoTime = tells === "" && writeTimeFields(before, settings) === "";
  return isStillNoTime ? { fields } : { fields, tells };
}

export function numberInTheField(
  value: number | null,
  last = Number.MAX_SAFE_INTEGER,
): number | null {
  if (value === null || Number.isNaN(value)) return null;
  return Math.trunc(Math.min(Math.max(value, 0), last));
}

function hoursOnTheClock(hours: number | null, settings: TimeSettings): number | null {
  const isPastTheClock = settings.format === "12h" && hours !== null && hours > 12;
  return isPastTheClock ? onTwelveHours(hours) : hours;
}

export function hoursStep(
  before: TimeFields,
  hours: number | null,
  settings: TimeSettings,
): TimeStep {
  const onTheClock = hoursOnTheClock(hours, settings);
  const last = settings.type === "duration" ? undefined : 23;
  return fieldsStep(before, { hours: numberInTheField(onTheClock, last) }, settings);
}

export function clearStep(): TimeStep {
  return { fields: noFields, tells: "" };
}

export function pasteStep(
  text: string,
  settings: TimeSettings,
  pasteSplit?: TimePickerPasteSplit,
): TimeStep | undefined {
  const time = pastedTime(text, settings, pasteSplit);
  return time === null ? undefined : timeStep(time, settings);
}

export function hoursLeftStep(before: TimeFields, settings: TimeSettings): TimeStep | undefined {
  const isZeroOnTwelve = settings.format === "12h" && before.hours === 0;
  return isZeroOnTwelve ? fieldsStep(before, { hours: onTwelveHours(0) }, settings) : undefined;
}

export function clampStep(before: TimeFields, settings: TimeSettings): TimeStep | undefined {
  const text = writeTimeFields(before, settings);
  if (text === "" || (!settings.min && !settings.max)) return undefined;
  const time = clampTime(text, settings);
  return time === text ? undefined : timeStep(time, settings);
}
