import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { raised } from "#/spec/look/button-family.ts";
import { fieldReference, mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const input = (props: PropsOf<"Input"> = {}) =>
  fixture("Input", { "aria-label": "Field", ...props });

const wrapper = (props: PropsOf<"InputWrapper">) =>
  fixture("InputWrapper", props, [fixture("Input")]);

const success = {
  light: "oklch(0.437 0.0759 188.22)",
  dark: "oklch(0.855 0.138 181.07)",
} as const;

const successLines = schemes.flatMap((scheme) => [
  ...(["default", "filled"] as const).map((variant) =>
    looks(input({ success: true, variant }), "outline-color", success[scheme], undefined, {
      at: { part: "input" },
      scheme,
    }),
  ),
  looks(input({ success: true }), "outline-color", success[scheme], undefined, {
    at: { part: "input" },
    scheme,
    state: "focus-visible",
  }),
]);

const clearButton = (props: PropsOf<"InputClearButton"> = {}, text?: string) =>
  fixture("Input.ClearButton", { "aria-label": "Clear", ...props }, text);

const clearButtonLooks = schemes.flatMap((scheme) => {
  const { foreground, muted, neutral, neutralForeground } = visualReference[scheme];
  const hover = mix(neutral, 96, neutralForeground, 4);
  const reached = ["hover", "pressed"] as const;
  const surface = raised[scheme];
  return [
    looks(clearButton(), "background-color", "transparent", undefined, { scheme }),
    looks(clearButton(), "color", muted, undefined, { scheme }),
    ...reached.flatMap((state) => [
      looks(clearButton(), "background-color", hover, undefined, { scheme, state }),
      ...[clearButton({ disabled: true }), clearButton({ variant: "transparent" })].map((still) =>
        looks(still, "background-color", "transparent", undefined, { scheme, state }),
      ),
    ]),
    looks(clearButton({ variant: "transparent" }), "color", foreground, undefined, { scheme }),
    looks(clearButton({}, "Clear"), "color", foreground, undefined, { scheme }),
    looks(clearButton({ variant: "subtle" }), "background-color", surface.background, undefined, {
      scheme,
    }),
    looks(clearButton({ variant: "subtle" }), "background-color", surface.hover, undefined, {
      scheme,
      state: "hover",
    }),
  ];
});

const at = { part: "input" };
const asterisk = { of: "Input.Label", part: "required" } as const;
const mouse = { at, state: "hover" } as const;

const surfaces = schemes.flatMap((scheme) => {
  const { danger, foreground, muted, neutral, softDanger, surface, surfaceShadow } = {
    ...visualReference[scheme],
    ...fieldReference[scheme],
  };
  const filled = { variant: "filled" } as const;
  return [
    looks(input(), "background-color", surface, undefined, { at, scheme }),
    looks(input(), "box-shadow", surfaceShadow, undefined, { at, scheme }),
    looks(input(), "background-color", mix(surface, 90, foreground, 2), undefined, {
      ...mouse,
      scheme,
    }),
    looks(input(filled), "background-color", neutral, undefined, {
      at,
      scheme,
    }),
    looks(input(filled), "background-color", mix(neutral, 96, foreground, 4), undefined, {
      ...mouse,
      scheme,
    }),
    looks(input({ error: true }), "outline-color", danger, undefined, { at, scheme }),
    looks(wrapper({ description: "Helps" }), "color", muted, undefined, {
      at: { of: "Input.Description", part: "root" },
      scheme,
    }),
    looks(
      wrapper({ error: "Wrong" }),
      "color",
      mix(danger, softDanger[0], foreground, softDanger[1]),
      undefined,
      { at: { of: "Input.Error", part: "root" }, scheme },
    ),
    ...[
      wrapper({ label: "Mail", required: true }),
      wrapper({ error: "Wrong", label: "Mail", required: true }),
    ].map((shown) => looks(shown, "color", danger, undefined, { at: asterisk, scheme })),
  ];
});

export const inputLook: LookSpec = [
  ...surfaces,
  ...clearButtonLooks,
  looks(clearButton(), "border-top-left-radius", "9999px"),
  looks(clearButton(), "transform", "scale(0.93)", undefined, { state: "pressed" }),
  looks(input(), "border-top-left-radius", fieldReference.radius, undefined, { at }),
  looks(input({ variant: "filled" }), "box-shadow", "none", undefined, { at }),
  looks(input(), "outline-width", "0px", undefined, { at }),
  looks(input({ error: true }), "outline-offset", "-1px", undefined, { at }),
  looks(input(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(input(), "transition-duration", fieldReference.duration, undefined, { at }),
  looks(input(), "transition-property", "none", undefined, { at, media: { reducedMotion: true } }),
  looks(input(), "font-size", "16px", undefined, { at, media: { width: "narrow" } }),
  looks(input(), "font-size", "14px", undefined, { at, media: { width: "md" } }),
  looks(input(), "border-top-width", "1px", undefined, { at: { part: "input" } }),
  looks(input({ variant: "unstyled" }), "background-color", "transparent", undefined, {
    at: { part: "input" },
  }),
  looks(input({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at: { part: "input" },
  }),
  looks(input({ error: true }), "outline-width", "1px", undefined, { at: { part: "input" } }),
  ...successLines,
  ...(["date", "datetime-local", "month", "time", "week"] as const).map((type) =>
    looks(input({ type }), "outline-width", statuses.focusRingWidth, undefined, {
      at: { part: "input" },
      state: "focus-visible",
    }),
  ),
  looks(input({ pointer: true }), "cursor", "pointer", undefined, { at: { part: "input" } }),
  looks(wrapper({ label: "Mail" }), "font-size", "14px", undefined, {
    at: { of: "Input.Label", part: "root" },
  }),
  looks(wrapper({ label: "Mail" }), "font-weight", "500", undefined, {
    at: { of: "Input.Label", part: "root" },
  }),
  looks(wrapper({ description: "Helps" }), "font-size", "12px", undefined, {
    at: { of: "Input.Description", part: "root" },
  }),
  looks(wrapper({ error: "Wrong" }), "font-size", "12px", undefined, {
    at: { of: "Input.Error", part: "root" },
  }),
  looks(wrapper({ success: "Fine" }), "font-size", "12px", undefined, {
    at: { of: "Input.Success", part: "root" },
  }),
];
