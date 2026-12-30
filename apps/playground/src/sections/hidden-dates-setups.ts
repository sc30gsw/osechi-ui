import type { HiddenDatesInputProps } from "@osechi/dates";

export const hiddenDatesSectionId = "dates-in-a-form";

export const hiddenDatesNames = {
  send: "Send the form",
  withTime: "Send the time too",
} as const;

type Picked = HiddenDatesInputProps & { readonly name: string };

export const hiddenDatesSetups = [
  { type: "default", value: "2026-03-10 09:30", name: "One day" },
  { type: "multiple", value: ["2026-03-10 09:30", "2026-03-20"], name: "Several days" },
  { type: "range", value: ["2026-03-10 09:30", "2026-03-20"], name: "First and last day" },
  { type: "range", value: ["2026-03-10 09:30", null], name: "No last day yet" },
] as const satisfies readonly Picked[];
