import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import {
  betweenTheEnds,
  mix,
  motion,
  pickerControlReference,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const control = (props: Partial<PropsOf<"PickerControl">> = {}) =>
  fixture("PickerControl", props, "March");

const { radius } = pickerControlReference;

const corners = [
  ["border-start-start-radius", "border-end-start-radius"],
  ["border-start-end-radius", "border-end-end-radius"],
] as const satisfies readonly (readonly LookProperty[])[];

const ranges = [
  [control(), [radius, radius]],
  [control({ inRange: true }), ["0px", "0px"]],
  [control({ firstInRange: true }), [radius, "0px"]],
  [control({ lastInRange: true }), ["0px", radius]],
  [control({ inRange: true, firstInRange: true, selected: true }), [radius, "0px"]],
  [control({ inRange: true, lastInRange: true, selected: true }), ["0px", radius]],
  [control({ inRange: true, selected: true }), [radius, radius]],
  [control({ inRange: true, firstInRange: true, lastInRange: true }), [radius, radius]],
] as const;

export const pickerControlLook: LookSpec = [
  looks(control(), "height", pickerControlReference.height),
  looks(control(), "font-size", pickerControlReference.fontSize),
  looks(control(), "font-weight", pickerControlReference.fontWeight),
  looks(control(), "transition-property", pickerControlReference.transitionProperty),
  looks(control(), "transition-duration", motion.colour),
  looks(control(), "transition-timing-function", motion.smooth),
  looks(control(), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(control({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(control({ disabled: true }), "cursor", "not-allowed"),
  looks(control({ disabled: true }), "text-decoration-line", "line-through"),
  ...ranges.flatMap(([ranged, radii]) =>
    corners.flatMap((side, at) => side.map((corner) => looks(ranged, corner, radii[at]))),
  ),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, foreground, neutral } = visualReference[scheme];
    const rangeBackground = mix(accent, betweenTheEnds[scheme].share, "transparent");
    return [
      looks(control(), "background-color", "transparent", undefined, { scheme }),
      looks(control(), "color", foreground, undefined, { scheme }),
      looks(control(), "background-color", neutral, undefined, { scheme, state: "hover" }),
      looks(control({ disabled: true }), "background-color", "transparent", undefined, {
        scheme,
        state: "hover",
      }),
      looks(control({ mod: { disabled: true } }), "background-color", "transparent", undefined, {
        scheme,
        state: "hover",
      }),
      looks(control({ selected: true }), "background-color", accent, undefined, { scheme }),
      looks(control({ selected: true }), "color", accentForeground, undefined, { scheme }),
      looks(
        control({ selected: true }),
        "background-color",
        mix(accent, 90, accentForeground, 10),
        undefined,
        { scheme, state: "hover" },
      ),
      looks(control({ inRange: true }), "background-color", rangeBackground, undefined, { scheme }),
      looks(control({ inRange: true }), "background-color", rangeBackground, undefined, {
        scheme,
        state: "hover",
      }),
      looks(control({ inRange: true }), "color", foreground, undefined, { scheme }),
      looks(control(), "outline-width", statuses.focusRingWidth, undefined, {
        scheme,
        state: "focus-visible",
      }),
      looks(control(), "outline-offset", statuses.focusRingOffset, undefined, {
        scheme,
        state: "focus-visible",
      }),
      looks(control(), "outline-color", accent, undefined, { scheme, state: "focus-visible" }),
    ];
  }),
];
