import {
  eraseStep,
  type FieldKey,
  type FieldStep,
  isEraser,
  isShortcut,
} from "#/src/internal-spin-value.ts";
import type { TimePickerAmPmLabels } from "#/src/types.ts";

export type DayPeriod = keyof TimePickerAmPmLabels;

export const dayPeriods = ["am", "pm"] as const satisfies readonly DayPeriod[];

export function dayPeriodOf(hour: number): DayPeriod {
  return hour >= 12 ? "pm" : "am";
}

export function hourOfTheDay(hours: number, period: DayPeriod): number {
  return (hours % 12) + (period === "pm" ? 12 : 0);
}

export function dayPeriodNamed(label: string, labels: TimePickerAmPmLabels): DayPeriod | null {
  const wanted = label.toLowerCase();
  return dayPeriods.find((period) => labels[period].toLowerCase() === wanted) ?? null;
}

export function dayPeriodAtTheEnd(
  text: string,
  labels: TimePickerAmPmLabels,
): { readonly period: DayPeriod; readonly before: string } | null {
  const written = text.toLowerCase();
  const period = dayPeriods.find(
    (each) => labels[each] !== "" && written.endsWith(labels[each].toLowerCase()),
  );
  return period === undefined
    ? null
    : { period, before: text.slice(0, text.length - labels[period].length) };
}

/** What a key or a text does to the day period. `typed` is the start of a label that both periods share so far. */
export type DayPeriodStep = FieldStep<DayPeriod | null> & { readonly typed: string };

const latinKeys: Readonly<Record<string, DayPeriod>> = { a: "am", p: "pm" };

function typedStep(
  character: string,
  typed: string,
  labels: TimePickerAmPmLabels,
): DayPeriodStep | undefined {
  for (const start of new Set([typed + character, character])) {
    const matches = dayPeriods.filter((period) =>
      labels[period].toLowerCase().startsWith(start.toLowerCase()),
    );
    if (matches.length === 1) return { value: matches[0], typed: "" };
    if (matches.length > 1) return { typed: start };
  }
  const value = latinKeys[character.toLowerCase()];
  return value === undefined ? undefined : { value, typed: "" };
}

export function dayPeriodKeyStep(
  key: FieldKey,
  field: { readonly value: DayPeriod | null; readonly typed: string },
  labels: TimePickerAmPmLabels,
): DayPeriodStep | undefined {
  const { value, typed } = field;
  if (isEraser(key)) {
    const onlyDropsTheTyped = typed !== "" && value === null;
    return { ...(onlyDropsTheTyped ? {} : eraseStep(value)), typed: "" };
  }
  if (isShortcut(key)) return undefined;
  if (key.key === "ArrowLeft") return { moves: "previous", typed: "" };
  if (key.key === "Home") return { value: "am", typed: "" };
  if (key.key === "End") return { value: "pm", typed: "" };
  if (key.key === "ArrowUp" || key.key === "ArrowDown") {
    return { value: value === "am" ? "pm" : "am", typed: "" };
  }
  const isCharacter = Array.from(key.key).length === 1 && key.key !== " ";
  return isCharacter ? (typedStep(key.key, typed, labels) ?? { typed }) : undefined;
}

export function dayPeriodTextStep(
  text: string,
  typed: string,
  labels: TimePickerAmPmLabels,
): DayPeriodStep {
  if (text === "") return { value: null, typed: "" };
  const written = dayPeriodAtTheEnd(text, labels);
  if (written !== null) return { value: written.period, typed: "" };
  const last = Array.from(text).at(-1) ?? "";
  return typedStep(last, typed, labels) ?? { typed };
}
