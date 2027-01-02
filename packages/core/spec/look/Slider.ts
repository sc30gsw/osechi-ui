import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const slider = (props: PropsOf<"Slider"> = {}) =>
  fixture("Slider", { "aria-label": "Volume", defaultValue: 50, ...props });

const track = { at: { part: "track" }, pseudo: "::before" } as const;
const pill = { at: { part: "thumb" }, pseudo: "::before" } as const;
const marks = [{ value: 10, label: "10" }];

export const sliderLook: LookSpec = [
  looks(slider(), "height", "20px", undefined, { at: { part: "track" } }),
  looks(slider({ orientation: "vertical" }), "width", "20px", undefined, { at: { part: "track" } }),
  looks(slider(), "border-top-left-radius", "12px", undefined, track),
  looks(slider(), "width", "28px", undefined, { at: { part: "thumb" } }),
  looks(slider(), "height", "20px", undefined, { at: { part: "thumb" } }),
  looks(slider({ orientation: "vertical" }), "height", "28px", undefined, {
    at: { part: "thumb" },
  }),
  looks(slider(), "cursor", "grab", undefined, { at: { part: "thumb" } }),
  looks(slider(), "width", "24px", undefined, pill),
  looks(slider(), "height", "16px", undefined, pill),
  looks(slider({ marks }), "width", "3px", undefined, { at: { part: "mark" } }),
  looks(slider({ marks }), "font-size", "12px", undefined, { at: { part: "markLabel" } }),
  looks(slider({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at: { part: "trackContainer" },
  }),
  looks(slider({ look: "thin" }), "border-top-width", "4px", undefined, pill),
  looks(slider({ look: "thin", marks }), "width", "4px", undefined, { at: { part: "mark" } }),
  looks(slider({ look: "thin", size: "xs", marks }), "width", "3px", undefined, {
    at: { part: "mark" },
  }),
  ...schemes.flatMap((scheme) => [
    looks(slider({ look: "thin" }), "border-top-color", visualReference[scheme].accent, undefined, {
      ...pill,
      scheme,
    }),
    looks(
      slider({ look: "thin" }),
      "background-color",
      visualReference[scheme].accentForeground,
      undefined,
      { ...pill, scheme },
    ),
    looks(
      slider({ look: "thin", marks: [{ value: 90 }] }),
      "background-color",
      visualReference[scheme].muted,
      undefined,
      { at: { part: "mark" }, scheme },
    ),
    looks(
      slider({ look: "thin", marks }),
      "background-color",
      visualReference[scheme].accentForeground,
      undefined,
      { at: { part: "mark" }, scheme },
    ),
    looks(slider(), "background-color", visualReference[scheme].neutral, undefined, {
      ...track,
      scheme,
    }),
    looks(slider(), "background-color", visualReference[scheme].accent, undefined, {
      at: { part: "bar" },
      scheme,
    }),
    looks(slider(), "background-color", visualReference[scheme].accent, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
    looks(slider(), "background-color", visualReference[scheme].accentForeground, undefined, {
      ...pill,
      scheme,
    }),
    looks(slider({ marks }), "color", visualReference[scheme].foreground, undefined, {
      at: { part: "markLabel" },
      scheme,
    }),
    looks(
      slider({ marks: [{ value: 90, label: "90" }] }),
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
