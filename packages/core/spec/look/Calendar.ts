import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import {
  calendarHeaderReference,
  dayReference,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const calendar = fixture("Calendar", { defaultDate: "2022-04-11" });
const selects = fixture("Calendar", { defaultDate: "2022-04-11", withNativeLevelSelect: true });
const disabled = fixture("Calendar", { date: "2022-04-11", withNativeLevelSelect: true });

const select = { part: "calendarHeaderSelect" } as const;

export const calendarLook: LookSpec = [
  looks(calendar, "height", calendarHeaderReference.controlSide, undefined, {
    at: { part: "calendarHeaderControl" },
  }),
  looks(calendar, "width", dayReference.side, undefined, { at: { part: "day" } }),
  looks(selects, "height", calendarHeaderReference.controlSide, undefined, { at: select }),
  looks(selects, "font-size", calendarHeaderReference.fontSize, undefined, { at: select }),
  looks(selects, "font-weight", calendarHeaderReference.fontWeight, undefined, { at: select }),
  looks(selects, "cursor", "pointer", undefined, { at: select }),
  looks(disabled, "cursor", "not-allowed", undefined, { at: select }),
  looks(disabled, "opacity", statuses.disabledOpacity, undefined, { at: select }),
  ...schemes.flatMap((scheme) => {
    const { accent, foreground } = visualReference[scheme];
    const focused = { at: select, scheme, state: "focus-visible" } as const;
    return [
      looks(selects, "color", foreground, undefined, { at: select, scheme }),
      looks(selects, "outline-color", accent, undefined, focused),
      looks(selects, "outline-width", statuses.focusRingWidth, undefined, focused),
      looks(selects, "outline-offset", statuses.focusRingOffset, undefined, focused),
    ];
  }),
];
