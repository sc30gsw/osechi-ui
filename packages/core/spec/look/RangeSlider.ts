import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const range = (props: PropsOf<"RangeSlider"> = {}) =>
  fixture("RangeSlider", { "aria-label": "Price", defaultValue: [20, 60], ...props });

const track = { at: { part: "track" }, pseudo: "::before" } as const;
const pill = { at: { part: "thumb" }, pseudo: "::before" } as const;
const marks = [{ value: 40, label: "40" }];

export const rangeSliderLook: LookSpec = [
  looks(range(), "height", "20px", undefined, { at: { part: "track" } }),
  looks(range({ orientation: "vertical" }), "width", "20px", undefined, { at: { part: "track" } }),
  looks(range(), "border-top-left-radius", "12px", undefined, track),
  looks(range(), "width", "28px", undefined, { at: { part: "thumb" } }),
  looks(range(), "height", "20px", undefined, { at: { part: "thumb" } }),
  looks(range({ orientation: "vertical" }), "height", "28px", undefined, {
    at: { part: "thumb" },
  }),
  looks(range(), "cursor", "grab", undefined, { at: { part: "thumb" } }),
  looks(range(), "width", "24px", undefined, pill),
  looks(range(), "height", "16px", undefined, pill),
  looks(range({ marks }), "width", "3px", undefined, { at: { part: "mark" } }),
  looks(range({ marks }), "font-size", "12px", undefined, { at: { part: "markLabel" } }),
  looks(range({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at: { part: "trackContainer" },
  }),
  looks(range({ look: "thin" }), "border-top-width", "4px", undefined, pill),
  looks(range({ look: "thin", marks }), "width", "4px", undefined, { at: { part: "mark" } }),
  looks(range({ look: "thin", size: "xs", marks }), "width", "3px", undefined, {
    at: { part: "mark" },
  }),
  ...schemes.flatMap((scheme) => [
    looks(range({ look: "thin" }), "border-top-color", visualReference[scheme].accent, undefined, {
      ...pill,
      scheme,
    }),
    looks(
      range({ look: "thin" }),
      "background-color",
      visualReference[scheme].accentForeground,
      undefined,
      { ...pill, scheme },
    ),
    looks(
      range({ look: "thin", marks: [{ value: 90 }] }),
      "background-color",
      visualReference[scheme].muted,
      undefined,
      { at: { part: "mark" }, scheme },
    ),
    looks(
      range({ look: "thin", marks }),
      "background-color",
      visualReference[scheme].accentForeground,
      undefined,
      { at: { part: "mark" }, scheme },
    ),
    looks(range(), "background-color", visualReference[scheme].neutral, undefined, {
      ...track,
      scheme,
    }),
    looks(range(), "background-color", visualReference[scheme].accent, undefined, {
      at: { part: "bar" },
      scheme,
    }),
    looks(range(), "background-color", visualReference[scheme].accent, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
    looks(range(), "background-color", visualReference[scheme].accentForeground, undefined, {
      ...pill,
      scheme,
    }),
    looks(range({ marks }), "color", visualReference[scheme].foreground, undefined, {
      at: { part: "markLabel" },
      scheme,
    }),
    looks(
      range({ marks: [{ value: 90, label: "90" }] }),
      "color",
      visualReference[scheme].muted,
      undefined,
      {
        at: { part: "markLabel" },
        scheme,
      },
    ),
  ]),
];
