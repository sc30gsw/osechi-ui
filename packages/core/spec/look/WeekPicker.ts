import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { pickerPresetsLook } from "#/spec/look/picker-presets.ts";
import {
  betweenTheEnds,
  dayReference,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const firstWeek = { part: "weekNumber" } as const;
const firstButton = { part: "weekControl" } as const;
const firstDay = { part: "day" } as const;

const month = { defaultDate: "2022-04-11" } as const;
const plain = fixture("WeekPicker", month);
const selected = fixture("WeekPicker", { ...month, value: "2022-03-28" });
const between = fixture("WeekPicker", {
  ...month,
  type: "range",
  value: ["2022-03-21", "2022-04-11"],
});

export const weekPickerLook: LookSpec = [
  ...pickerPresetsLook("WeekPicker"),
  looks(plain, "height", dayReference.side, undefined, { at: firstButton }),
  looks(plain, "cursor", "pointer", undefined, { at: firstButton }),
  looks(
    fixture("WeekPicker", { ...month, minDate: "2022-04-04" }),
    "cursor",
    "not-allowed",
    undefined,
    {
      at: firstButton,
    },
  ),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, foreground } = visualReference[scheme];
    const focused = { at: firstButton, scheme, state: "focus-visible" } as const;
    return [
      looks(plain, "background-color", "transparent", undefined, { at: firstWeek, scheme }),
      looks(selected, "background-color", accent, undefined, { at: firstWeek, scheme }),
      looks(selected, "color", accentForeground, undefined, { at: firstButton, scheme }),
      looks(between, "background-color", betweenTheEnds[scheme].fill, undefined, {
        at: firstWeek,
        scheme,
      }),
      looks(between, "background-color", "transparent", undefined, { at: firstDay, scheme }),
      looks(between, "color", foreground, undefined, { at: firstButton, scheme }),
      looks(plain, "outline-color", accent, undefined, focused),
      looks(plain, "outline-width", statuses.focusRingWidth, undefined, focused),
    ];
  }),
];
