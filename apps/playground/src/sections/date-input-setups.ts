import type { DateInputProps } from "@osechi/dates";

export const dateInputSectionId = "input-of-a-date";
export const dateInputPortalId = "date-input-portal";
export const dateInputFormId = "date-input-form";

export const dateInputNames = {
  arrival: "Arrival",
  release: "Release",
  meeting: "Meeting",
} as const;

export const dateInputActions = {
  open: "Open the arrival",
  send: "Send the arrival",
  clear: "Empty the arrival",
} as const;

export const dateInputSettings = {
  fixes: "Write the arrival again when it is left",
  readOnly: "Keep the arrival as it is",
} as const;

export const toldName = "What the date inputs told the app";

export const releaseBounds = { minDate: "2026-03-01", maxDate: "2026-06-30" } as const;

export const releasePresets: NonNullable<DateInputProps["presets"]> = [
  { label: "Start of spring", value: "2026-03-20" },
  { label: "End of June", value: "2026-06-30" },
];

const words: Readonly<Record<string, string>> = { spring: "2026-03-20", june: "2026-06-30" };

export const readWord = (text: string) => words[text.trim().toLowerCase()] ?? null;

export const inSlashes = (date: string) => date.replaceAll("-", "/");
