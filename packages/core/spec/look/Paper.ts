import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { fieldOnASurface, mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const paper = (props: Parameters<typeof fixture<"Paper">>[1] = {}) =>
  fixture("Paper", props, "Content");

const focusable = unbuilt("Paper", { component: "a", href: "#paper" }, "Content");

const input = { at: { of: "Input", part: "input" } } as const;

const aroundAField = fixture("Paper", {}, [fixture("Input")]);
const cardAroundAField = fixture("Card", {}, [fixture("Input")]);
const greyFieldset = fixture("Paper", {}, [
  fixture("Fieldset", { legend: "Address", variant: "filled" }, [fixture("Input")]),
]);

const filledAccordion = fixture("Paper", {}, [
  fixture("Accordion", { variant: "filled", defaultValue: "a" }, [
    fixture("AccordionItem", { value: "a" }, [fixture("AccordionPanel", {}, [fixture("Input")])]),
  ]),
]);

const surfaceHover = {
  light: mix(visualReference.light.surface, 92, visualReference.light.foreground, 8),
  dark: mix(visualReference.dark.surface, 92, visualReference.dark.foreground, 8),
};

export const paperLook: LookSpec = [
  looks(paper(), "border-top-left-radius", "1.5rem"),
  looks(paper({ withBorder: true }), "border-top-width", "1px"),
  looks(paper(), "transform", "none", undefined, { state: "pressed" }),
  looks(focusable, "transform", "scale(0.985)", undefined, { state: "pressed" }),
  looks(focusable, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(focusable, "cursor", "pointer"),
  ...schemes.flatMap((scheme) => [
    ...[aroundAField, cardAroundAField].map((around) =>
      looks(around, "background-color", fieldOnASurface(scheme).background, undefined, {
        ...input,
        scheme,
      }),
    ),
    looks(aroundAField, "box-shadow", fieldOnASurface(scheme).line, undefined, {
      ...input,
      scheme,
    }),
    ...[greyFieldset, filledAccordion].map((around) =>
      looks(around, "box-shadow", fieldOnASurface(scheme).lineOnGrey, undefined, {
        ...input,
        scheme,
      }),
    ),
    looks(greyFieldset, "background-color", fieldOnASurface(scheme).onGrey, undefined, {
      ...input,
      scheme,
    }),
    looks(paper(), "background-color", visualReference[scheme].surface, undefined, {
      scheme,
      state: "hover",
    }),
    looks(focusable, "background-color", surfaceHover[scheme], undefined, {
      scheme,
      state: "hover",
    }),
    looks(focusable, "background-color", surfaceHover[scheme], undefined, {
      scheme,
      state: "pressed",
    }),
    looks(paper({ shadow: "xs" }), "box-shadow", visualReference[scheme].surfaceShadow, undefined, {
      scheme,
    }),
    looks(paper({ shadow: "sm" }), "box-shadow", visualReference[scheme].surfaceShadow, undefined, {
      scheme,
    }),
    looks(paper({ shadow: "md" }), "box-shadow", visualReference[scheme].overlayShadow, undefined, {
      scheme,
    }),
    looks(paper(), "background-color", visualReference[scheme].surface, undefined, { scheme }),
    looks(paper(), "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(
      paper({ withBorder: true }),
      "border-top-color",
      visualReference[scheme].border,
      undefined,
      {
        scheme,
      },
    ),
    looks(focusable, "outline-style", "solid", undefined, { scheme, state: "focus-visible" }),
    looks(focusable, "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(focusable, "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
