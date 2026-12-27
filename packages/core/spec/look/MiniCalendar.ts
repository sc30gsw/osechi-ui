import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import {
  calendarHeaderReference,
  dayReference,
  mix,
  motion,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const calendar = (props: Partial<PropsOf<"MiniCalendar">> = {}) =>
  fixture("MiniCalendar", { date: "2025-01-15", numberOfDays: 1, ...props });

const selected = (props: Partial<PropsOf<"MiniCalendar">> = {}) =>
  calendar({ value: "2025-01-15", ...props });

const afterwards = { minDate: "2025-01-20" } as const;
const disabled = calendar(afterwards);

const { controlRadius, controlTransition, pressedScale } = calendarHeaderReference;

function on(part: "control" | "day" | "dayMonth" | "dayNumber") {
  return (
    shown: ReturnType<typeof calendar>,
    property: LookProperty,
    value: string,
    placement: Parameters<typeof looks>[4] = {},
  ) => looks(shown, property, value, undefined, { at: { part }, ...placement });
}

const control = on("control");
const day = on("day");
const month = on("dayMonth");
const number = on("dayNumber");

export const miniCalendarLook: LookSpec = [
  looks(calendar(), "font-size", "0.875rem"),
  control(calendar(), "width", "1.75rem"),
  control(calendar(), "border-start-start-radius", controlRadius),
  control(calendar(), "transition-property", controlTransition.property),
  control(calendar(), "transition-duration", controlTransition.duration),
  control(calendar(), "transition-timing-function", motion.out),
  control(calendar(), "transition-property", "none", { media: { reducedMotion: true } }),
  control(calendar(), "transform", pressedScale, { state: "pressed" }),
  control(calendar(), "cursor", "pointer"),
  control(disabled, "transform", "none", { state: "pressed" }),
  control(disabled, "opacity", statuses.disabledOpacity),
  control(disabled, "cursor", "not-allowed"),
  day(calendar(), "padding-top", "0.65625rem"),
  day(calendar(), "padding-inline-start", "0.65625rem"),
  day(calendar(), "border-start-start-radius", dayReference.radius),
  day(calendar(), "transition-property", "transform"),
  day(calendar(), "transition-duration", motion.press),
  day(calendar(), "transition-timing-function", motion.out),
  day(calendar(), "transition-property", "none", { media: { reducedMotion: true } }),
  day(calendar(), "transform", pressedScale, { state: "pressed" }),
  day(disabled, "transform", "none", { state: "pressed" }),
  day(disabled, "opacity", statuses.disabledOpacity),
  day(disabled, "cursor", "not-allowed"),
  day(disabled, "text-decoration-line", "line-through"),
  month(calendar(), "font-size", "0.65625rem"),
  month(calendar(), "font-weight", dayReference.fontWeight),
  month(calendar(), "opacity", "0.65"),
  month(selected(), "opacity", "1"),
  number(calendar(), "font-size", "0.7875rem"),
  number(calendar(), "font-weight", dayReference.fontWeight),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, foreground, neutral, softForeground } =
      visualReference[scheme];
    const [accentShare, foregroundShare] = softForeground;
    const hovered = { scheme, state: "hover" } as const;
    const focused = { scheme, state: "focus-visible" } as const;
    return [
      control(calendar(), "color", mix(accent, accentShare, foreground, foregroundShare), {
        scheme,
      }),
      control(calendar(), "background-color", "transparent", { scheme }),
      control(calendar(), "background-color", neutral, hovered),
      control(disabled, "background-color", "transparent", hovered),
      day(calendar(), "background-color", "transparent", { scheme }),
      day(calendar(), "background-color", neutral, hovered),
      day(disabled, "background-color", "transparent", hovered),
      day(selected(), "background-color", accent, { scheme }),
      day(selected(), "background-color", mix(accent, 90, accentForeground, 10), hovered),
      day(selected(afterwards), "background-color", accent, hovered),
      month(calendar(), "color", foreground, { scheme }),
      month(selected(), "color", accentForeground, { scheme }),
      number(calendar(), "color", foreground, { scheme }),
      number(selected(), "color", accentForeground, { scheme }),
      ...[control, day].flatMap((part) => [
        part(calendar(), "outline-width", statuses.focusRingWidth, focused),
        part(calendar(), "outline-offset", statuses.focusRingOffset, focused),
        part(calendar(), "outline-color", accent, focused),
      ]),
    ];
  }),
];
