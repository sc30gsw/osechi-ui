import { calendarHeaderSpec } from "#/spec/CalendarHeader.ts";
import { calendarHeaderLook } from "#/spec/look/CalendarHeader.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const calendarHeaderRows = {
  CalendarHeader: {
    function: { written: calendarHeaderSpec },
    look: { written: calendarHeaderLook },
  },
} as const satisfies RegistryRows;

type Own = typeof calendarHeaderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
