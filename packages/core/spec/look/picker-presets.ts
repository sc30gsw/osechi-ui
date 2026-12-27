import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const list = { part: "presetsList" } as const;
const button = { part: "presetButton" } as const;

export function pickerPresetsLook(
  component: "DatePicker" | "MonthPicker" | "QuarterPicker" | "WeekPicker" | "YearPicker",
): LookSpec {
  const picker = fixture(component, {
    defaultDate: "2022-04-11",
    presets: [{ label: "First", value: "2022-04-11" }],
  });
  return [
    looks(picker, "border-right-width", "1px", undefined, { at: list }),
    looks(picker, "font-size", "12px", undefined, { at: button }),
    looks(picker, "white-space", "nowrap", undefined, { at: button }),
    looks(picker, "cursor", "pointer", undefined, { at: button }),
    looks(picker, "text-align", "start", undefined, { at: button }),
    looks(picker, "border-start-start-radius", "1rem", undefined, { at: button }),
    looks(picker, "transition-property", "background-color", undefined, { at: button }),
    looks(picker, "transition-duration", motion.colour, undefined, { at: button }),
    looks(picker, "transition-timing-function", motion.smooth, undefined, { at: button }),
    looks(picker, "transition-property", "none", undefined, {
      at: button,
      media: { reducedMotion: true },
    }),
    ...schemes.flatMap((scheme) => {
      const { accent, foreground, neutral } = visualReference[scheme];
      const at = button;
      const focused = { at, scheme, state: "focus-visible" } as const;
      return [
        looks(picker, "color", foreground, undefined, { at, scheme }),
        looks(picker, "background-color", "transparent", undefined, { at, scheme }),
        looks(picker, "background-color", neutral, undefined, { at, scheme, state: "hover" }),
        looks(picker, "background-color", neutral, undefined, { at, scheme, state: "pressed" }),
        looks(picker, "outline-color", accent, undefined, focused),
        looks(picker, "outline-width", statuses.focusRingWidth, undefined, focused),
        looks(picker, "outline-offset", statuses.focusRingOffset, undefined, focused),
      ];
    }),
  ];
}
