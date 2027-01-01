import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import {
  betweenTheEnds,
  dayReference,
  mix,
  motion,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const day = (props: Partial<PropsOf<"Day">> = {}) =>
  fixture("Day", { date: "2022-02-03", ...props });

const today = (props: Partial<PropsOf<"Day">> = {}) =>
  fixture("Day", {
    get date() {
      return Temporal.Now.plainDateISO().toString();
    },
    highlightToday: true,
    ...props,
  });

const corners = [
  "border-start-start-radius",
  "border-end-start-radius",
  "border-start-end-radius",
  "border-end-end-radius",
] as const satisfies readonly LookProperty[];

const ranges = [
  [day(), [dayReference.radius, dayReference.radius]],
  [day({ inRange: true }), ["0px", "0px"]],
  [day({ firstInRange: true }), [dayReference.radius, "0px"]],
  [day({ lastInRange: true }), ["0px", dayReference.radius]],
  [day({ inRange: true, firstInRange: true, selected: true }), [dayReference.radius, "0px"]],
  [day({ inRange: true, lastInRange: true, selected: true }), ["0px", dayReference.radius]],
  [
    day({ inRange: true, firstInRange: true, lastInRange: true, selected: true }),
    [dayReference.radius, dayReference.radius],
  ],
] as const;

export const dayLook: LookSpec = [
  looks(day(), "width", dayReference.side),
  looks(day(), "height", dayReference.side),
  looks(day(), "font-size", dayReference.fontSize),
  looks(day(), "font-weight", dayReference.fontWeight),
  looks(day({ outside: true }), "font-weight", "400"),
  looks(day(), "transform", "scale(0.95)", undefined, { state: "pressed" }),
  looks(day({ static: true }), "transform", "none", undefined, { state: "pressed" }),
  looks(day(), "transition-property", "transform"),
  looks(day(), "transition-duration", motion.press),
  looks(day(), "transition-timing-function", motion.out),
  looks(day(), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(day({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(day({ disabled: true }), "cursor", "not-allowed"),
  looks(day({ disabled: true }), "text-decoration-line", "line-through"),
  looks(day({ static: true }), "cursor", "default"),
  ...ranges.flatMap(([fixture, [start, end]]) =>
    corners.map((corner) => looks(fixture, corner, corner.includes("start-radius") ? start : end)),
  ),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, foreground, muted, neutral, soft, softHover } =
      visualReference[scheme];
    const [accentShare, foregroundShare] = visualReference[scheme].softForeground;
    const softBackground = mix(accent, soft, "transparent");
    return [
      looks(day(), "background-color", "transparent", undefined, { scheme }),
      looks(day(), "color", foreground, undefined, { scheme }),
      looks(day(), "background-color", neutral, undefined, { scheme, state: "hover" }),
      looks(day({ static: true }), "background-color", "transparent", undefined, {
        scheme,
        state: "hover",
      }),
      looks(day({ selected: true }), "background-color", accent, undefined, { scheme }),
      looks(day({ selected: true }), "color", accentForeground, undefined, { scheme }),
      looks(
        day({ selected: true }),
        "background-color",
        mix(accent, 90, accentForeground, 10),
        undefined,
        { scheme, state: "hover" },
      ),
      looks(today(), "background-color", softBackground, undefined, { scheme }),
      looks(today(), "color", mix(accent, accentShare, foreground, foregroundShare), undefined, {
        scheme,
      }),
      looks(today(), "background-color", mix(accent, softHover, "transparent"), undefined, {
        scheme,
        state: "hover",
      }),
      looks(today({ selected: true }), "background-color", accent, undefined, { scheme }),
      looks(
        day({ inRange: true }),
        "background-color",
        mix(accent, betweenTheEnds[scheme].share, "transparent"),
        undefined,
        { scheme },
      ),
      looks(
        day({ inRange: true, weekend: true }),
        "color",
        betweenTheEnds[scheme].weekend,
        undefined,
        { scheme },
      ),
      looks(day({ outside: true }), "color", muted, undefined, { scheme }),
      looks(day({ outside: true }), "color", muted, undefined, { scheme, state: "hover" }),
      looks(day({ outside: true, inRange: true }), "color", muted, undefined, { scheme }),
      looks(day({ outside: true, selected: true }), "color", accentForeground, undefined, {
        scheme,
      }),
      looks(day({ outside: true, disabled: true }), "color", foreground, undefined, { scheme }),
      looks(day(), "outline-width", statuses.focusRingWidth, undefined, {
        scheme,
        state: "focus-visible",
      }),
      looks(day(), "outline-offset", statuses.focusRingOffset, undefined, {
        scheme,
        state: "focus-visible",
      }),
      looks(day(), "outline-color", accent, undefined, { scheme, state: "focus-visible" }),
    ];
  }),
];
