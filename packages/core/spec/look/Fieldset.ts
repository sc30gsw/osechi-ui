import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const fieldset = (props: PropsOf<"Fieldset"> = {}) =>
  fixture("Fieldset", { legend: "Address", ...props }, "Fields");

const legend = { at: { part: "legend" } } as const;

const page = { light: "oklch(0.9702 0 0)", dark: "oklch(12% 0.005 285.823)" } as const;

export const fieldsetLook: LookSpec = [
  looks(fieldset(), "border-top-width", "1px"),
  looks(fieldset(), "border-top-left-radius", "0.375rem"),
  looks(fieldset(), "padding-top", "0.5rem"),
  looks(fieldset(), "padding-bottom", "1.25rem"),
  looks(fieldset(), "padding-inline-start", "1.25rem"),
  looks(fieldset({ variant: "unstyled" }), "border-top-width", "0px"),
  looks(fieldset({ variant: "unstyled" }), "padding-top", "0px"),
  looks(fieldset({ variant: "unstyled" }), "background-color", "transparent"),
  looks(fieldset(), "font-size", "1rem", undefined, legend),
  looks(fieldset(), "font-weight", "500", undefined, legend),
  ...schemes.flatMap((scheme) => [
    looks(fieldset(), "background-color", page[scheme], undefined, { scheme }),
    looks(
      fieldset({ variant: "filled" }),
      "background-color",
      visualReference[scheme].surface,
      undefined,
      { scheme },
    ),
    ...(["default", "filled"] as const).map((variant) =>
      looks(fieldset({ variant }), "border-top-color", visualReference[scheme].border, undefined, {
        scheme,
      }),
    ),
    looks(fieldset(), "color", visualReference[scheme].foreground, undefined, {
      ...legend,
      scheme,
    }),
  ]),
];
