import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf, Scheme, State } from "#/spec/format.ts";
import {
  motion,
  schemes,
  skeletonReference,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const carousel = (props: Partial<PropsOf<"Carousel">> = {}) =>
  fixture("Carousel", { "aria-label": "Photos", initialSlide: 1, ...props }, [
    fixture("CarouselSlide", {}, "One"),
    fixture("CarouselSlide", {}, "Two"),
  ]);

type Spot = {
  readonly state?: State;
  readonly scheme?: Scheme;
  readonly media?: LookEntry["media"];
  readonly props?: Partial<PropsOf<"Carousel">>;
};

const entryAt =
  (part: string, given: Partial<PropsOf<"Carousel">> = {}) =>
  (property: LookProperty, value: string, { props, ...spot }: Spot = {}): LookEntry =>
    looks(carousel({ ...given, ...props }), property, value, undefined, { at: { part }, ...spot });

const control = entryAt("control");
const inactiveControl = entryAt("control", { initialSlide: 0 });
const playControl = entryAt("playControl", { autoplay: true });
const indicator = entryAt("indicator", { withIndicators: true });
const shownIndicator = entryAt("indicator", { withIndicators: true, initialSlide: 0 });
const vertical = { props: { orientation: "vertical", height: 200 } } as const;
const reducedMotion = { media: { reducedMotion: true } } as const;

export const carouselLook: LookSpec = [
  looks(carousel(), "padding-inline-start", "12px", undefined, { at: { part: "controls" } }),
  looks(carousel({ slideGap: "md" }), "column-gap", "16px", undefined, {
    at: { part: "container" },
  }),
  ...[control, playControl].flatMap((entry) => [
    entry("width", "36px"),
    entry("height", "36px"),
    entry("width", "40px", { props: { controlSize: 40 } }),
    entry("height", "40px", { props: { controlSize: 40 } }),
    entry("opacity", "1"),
    entry("cursor", "pointer"),
    entry("border-top-color", "transparent"),
    entry("transform", statuses.pressedScale, { state: "pressed" }),
    entry("transition-property", "transform, background-color, opacity"),
    entry("transition-duration", `${motion.press}, ${motion.colour}, ${motion.colour}`),
    entry("transition-property", "none", reducedMotion),
    ...schemes.flatMap((scheme) => {
      const { accent, foreground, surface } = visualReference[scheme];
      const oneStepOn = skeletonReference.surfaceTertiary[scheme];
      return [
        entry("background-color", surface, { scheme }),
        entry("background-color", oneStepOn, { scheme, state: "hover" }),
        entry("background-color", oneStepOn, { scheme, state: "pressed" }),
        entry("color", foreground, { scheme }),
        entry("outline-color", accent, { scheme, state: "focus-visible" }),
        entry("outline-width", statuses.focusRingWidth, { scheme, state: "focus-visible" }),
      ];
    }),
  ]),
  inactiveControl("opacity", statuses.disabledOpacity),
  inactiveControl("cursor", "not-allowed"),
  inactiveControl("transform", "none", { state: "pressed" }),
  ...schemes.map((scheme) =>
    inactiveControl("background-color", visualReference[scheme].surface, {
      scheme,
      state: "hover",
    }),
  ),
  ...[indicator, shownIndicator].flatMap((entry) => [
    entry("height", "8px"),
    entry("width", "8px", vertical),
    entry("transition-property", "width, height, background-color"),
    entry("transition-duration", motion.press),
    entry("transition-timing-function", motion.outFluid),
    entry("transition-property", "none", reducedMotion),
  ]),
  indicator("width", "8px"),
  indicator("height", "8px", vertical),
  ...schemes.flatMap((scheme) => [
    indicator("background-color", "rgb(255 255 255 / 0.6)", { scheme }),
    indicator("background-color", "#fff", { scheme, state: "hover" }),
    shownIndicator("background-color", "#fff", { scheme }),
  ]),
  shownIndicator("width", "22px"),
  shownIndicator("height", "22px", vertical),
];
