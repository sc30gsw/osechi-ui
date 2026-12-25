import { calendarSpec } from "#/spec/Calendar.ts";
import { calendarLook } from "#/spec/look/Calendar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const calendarRows = {
  Calendar: {
    function: { written: calendarSpec },
    look: { written: calendarLook },
  },
} as const satisfies RegistryRows;

type Own = typeof calendarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
