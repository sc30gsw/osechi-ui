import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, progressReference, schemes, visualReference } from "#/spec/look/reference.ts";

const meter = (props: Partial<PropsOf<"Meter">> = {}) =>
  fixture("Meter", { value: 40, label: "Disk", withValue: true, ...props });

const track = { at: { part: "track" } } as const;
const bar = { at: { part: "bar" } } as const;

const tones = {
  good: { value: 40, low: 50, high: 80, optimum: 0 },
  fair: { value: 60, low: 50, high: 80, optimum: 0 },
  poor: { value: 90, low: 50, high: 80, optimum: 0 },
} as const;

const toneColours = {
  good: "oklch(0.7329 0.1935 150.81)",
  fair: { light: "oklch(0.7819 0.1585 72.33)", dark: "oklch(0.8203 0.1388 76.34)" },
} as const;

export const meterLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(meter(), "background-color", visualReference[scheme].neutral, undefined, {
      ...track,
      scheme,
    }),
    looks(meter(), "background-color", visualReference[scheme].accent, undefined, {
      ...bar,
      scheme,
    }),
    looks(meter(tones.good), "background-color", toneColours.good, undefined, { ...bar, scheme }),
    looks(meter(tones.fair), "background-color", toneColours.fair[scheme], undefined, {
      ...bar,
      scheme,
    }),
    looks(meter(tones.poor), "background-color", visualReference[scheme].danger, undefined, {
      ...bar,
      scheme,
    }),
  ]),
  ...Object.entries(progressReference.sizes).flatMap(([size, { height, radius }]) => [
    looks(meter({ size }), "height", height, undefined, track),
    looks(meter({ size }), "border-top-left-radius", radius, undefined, track),
    looks(meter({ size }), "border-top-left-radius", radius, undefined, bar),
  ]),
  looks(meter(), "border-top-width", "0px", undefined, track),
  looks(meter(), "font-size", "0.875rem", undefined, { at: { part: "label" } }),
  looks(meter(), "font-weight", "500", undefined, { at: { part: "label" } }),
  looks(meter(), "font-size", "0.875rem", undefined, { at: { part: "value" } }),
  looks(meter(), "transition-property", "width, background-color", undefined, bar),
  looks(meter(), "transition-duration", progressReference.duration, undefined, bar),
  looks(meter(), "transition-timing-function", motion.out, undefined, bar),
  looks(meter(), "transition-property", "none", undefined, {
    ...bar,
    media: { reducedMotion: true },
  }),
];
