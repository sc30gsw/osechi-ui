import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf, Scheme, State } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const carousel = (props: Partial<PropsOf<"Carousel">> = {}) =>
  fixture("Carousel", { "aria-label": "Photos", initialSlide: 1, ...props }, [
    fixture("CarouselSlide", {}, "One"),
    fixture("CarouselSlide", {}, "Two"),
  ]);

function entry(
  property: LookProperty,
  value: string,
  at: { state?: State; scheme?: Scheme; props?: Partial<PropsOf<"Carousel">> } = {},
): LookEntry {
  const { props, ...spot } = at;
  return looks(carousel(props), property, value, undefined, { at: { part: "control" }, ...spot });
}

export const carouselLook: LookSpec = [
  looks(carousel(), "padding-inline-start", "12px", undefined, { at: { part: "controls" } }),
  looks(carousel({ slideGap: "md" }), "column-gap", "16px", undefined, {
    at: { part: "container" },
  }),
  entry("width", "26px"),
  entry("height", "26px"),
  entry("width", "40px", { props: { controlSize: 40 } }),
  ...(["width", "height"] as const).map((side) =>
    looks(carousel({ autoplay: true, controlSize: 40 }), side, "40px", undefined, {
      at: { part: "playControl" },
    }),
  ),
  entry("opacity", "0.85"),
  entry("opacity", "1", { state: "hover" }),
  entry("border-top-width", "1px"),
  entry("cursor", "pointer"),
  ...schemes.flatMap((scheme) => {
    const { accent, border, foreground, surface } = visualReference[scheme];
    return [
      entry("background-color", surface, { scheme }),
      entry("color", foreground, { scheme }),
      entry("border-top-color", border, { scheme }),
      entry("outline-color", accent, { scheme, state: "focus-visible" }),
      entry("outline-width", statuses.focusRingWidth, {
        scheme,
        state: "focus-visible",
      }),
    ];
  }),
];
