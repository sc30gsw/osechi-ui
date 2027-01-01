import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const slider = (props: PropsOf<"AngleSlider"> = {}) =>
  fixture("AngleSlider", { "aria-label": "Angle", defaultValue: 50, ...props });

const thumb = { at: { part: "thumb" } } as const;
const mark = { at: { part: "mark" }, pseudo: "::before" } as const;
const needle = { ...thumb, pseudo: "::before" } as const;

export const angleSliderLook: LookSpec = [
  looks(slider(), "width", "60px"),
  looks(slider(), "height", "60px"),
  looks(
    slider({ style: { "--osechi-color-track": "rgb(185, 167, 255)" } }),
    "background-color",
    "rgb(185, 167, 255)",
  ),
  looks(slider(), "width", "4px", undefined, needle),
  looks(slider(), "height", "10px", undefined, needle),
  looks(slider(), "font-size", "12px", undefined, { at: { part: "label" } }),
  looks(slider({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(slider({ marks: [{ value: 90 }] }), "opacity", "1", undefined, mark),
  ...schemes.flatMap((scheme) => [
    looks(slider(), "background-color", visualReference[scheme].neutral, undefined, { scheme }),
    looks(slider(), "background-color", visualReference[scheme].accent, undefined, {
      ...needle,
      scheme,
    }),
    looks(
      slider({ marks: [{ value: 90 }] }),
      "background-color",
      visualReference[scheme].muted,
      undefined,
      { ...mark, scheme },
    ),
    looks(slider(), "color", visualReference[scheme].foreground, undefined, {
      at: { part: "label" },
      scheme,
    }),
    looks(slider(), "outline-color", visualReference[scheme].accent, undefined, {
      ...thumb,
      scheme,
    }),
  ]),
  looks(slider(), "outline-width", statuses.focusRingWidth, undefined, thumb),
  looks(slider(), "outline-offset", statuses.focusRingOffset, undefined, thumb),
];
