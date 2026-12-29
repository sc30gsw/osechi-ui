import { miniCalendarLook } from "#/spec/look/MiniCalendar.ts";
import { miniCalendarSpec } from "#/spec/MiniCalendar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const miniCalendarRows = {
  MiniCalendar: {
    function: { written: miniCalendarSpec },
    look: { written: miniCalendarLook },
  },
} as const satisfies RegistryRows;

type Own = typeof miniCalendarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
