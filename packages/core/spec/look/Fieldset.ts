import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { fieldOnASurface, mix, schemes, visualReference } from "#/spec/look/reference.ts";

const fieldset = (props: PropsOf<"Fieldset"> = {}) =>
  fixture("Fieldset", { legend: "Address", ...props }, "Fields");

const input = { at: { of: "Input", part: "input" } } as const;

const aroundAField = (props: PropsOf<"Fieldset">) =>
  fixture("Fieldset", { legend: "Address", ...props }, [fixture("Input")]);

const legend = { at: { part: "legend" } } as const;

const groundsOfAField = (scheme: (typeof schemes)[number]): LookSpec => {
  const { surface: none } = visualReference[scheme];
  const { background: raised, line, lineOnGrey, onGrey } = fieldOnASurface(scheme);
  const edge = (around: Parameters<typeof looks>[0], value: string) =>
    looks(around, "box-shadow", value, undefined, { ...input, scheme });
  const ground = (around: Parameters<typeof looks>[0], value: string) =>
    looks(around, "background-color", value, undefined, { ...input, scheme });
  return [
    ground(aroundAField({}), raised),
    edge(aroundAField({}), line),
    ground(aroundAField({ variant: "filled" }), none),
    ground(aroundAField({ variant: "unstyled" }), none),
    ground(fixture("Fieldset", {}, [aroundAField({ variant: "filled" })]), onGrey),
    edge(fixture("Fieldset", {}, [aroundAField({ variant: "filled" })]), lineOnGrey),
    ground(fixture("Fieldset", {}, [aroundAField({ variant: "unstyled" })]), raised),
    ...(
      [
        ["background-color", raised],
        ["box-shadow", line],
      ] as const
    ).map(([property, value]) =>
      looks(
        fixture("Fieldset", {}, [
          unbuilt("Box", { "data-osechi-color-scheme": scheme }, [fixture("Input")]),
        ]),
        property,
        value,
        undefined,
        { ...input, scheme: scheme === "light" ? "dark" : "light" },
      ),
    ),
  ];
};

export const fieldsetLook: LookSpec = [
  looks(fieldset(), "border-top-left-radius", "24px"),
  looks(fieldset(), "padding-top", "24px"),
  looks(fieldset(), "padding-bottom", "24px"),
  looks(fieldset(), "padding-inline-start", "24px"),
  looks(fieldset({ variant: "filled" }), "box-shadow", "none"),
  looks(fieldset({ variant: "unstyled" }), "border-top-width", "0px"),
  looks(fieldset({ variant: "unstyled" }), "padding-top", "0px"),
  looks(fieldset({ variant: "unstyled" }), "background-color", "transparent"),
  looks(fieldset(), "font-size", "1rem", undefined, legend),
  looks(fieldset(), "font-weight", "500", undefined, legend),
  ...schemes.flatMap((scheme) => [
    ...groundsOfAField(scheme),
    looks(fieldset(), "background-color", visualReference[scheme].surface, undefined, { scheme }),
    looks(fieldset(), "box-shadow", visualReference[scheme].surfaceShadow, undefined, { scheme }),
    looks(
      fieldset({ variant: "filled" }),
      "background-color",
      mix(visualReference[scheme].foreground, visualReference[scheme].fill, "transparent"),
      undefined,
      { scheme },
    ),
    ...(["default", "filled"] as const).map((variant) =>
      looks(
        fieldset({ variant, legendPlacement: "border" }),
        "border-top-color",
        visualReference[scheme].border,
        undefined,
        { scheme },
      ),
    ),
    looks(fieldset(), "color", visualReference[scheme].foreground, undefined, {
      ...legend,
      scheme,
    }),
  ]),
];
