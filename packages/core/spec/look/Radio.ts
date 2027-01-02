import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { inlineCardLooks } from "#/spec/look/inline-card.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const radio = (props: PropsOf<"Radio"> = {}) => fixture("Radio", { label: "Tokyo", ...props });

const at = { part: "radio" };
const icon = { part: "icon" };
const inner = { part: "inner" };
const label = { part: "label" };

const inAFieldset = fixture("Fieldset", { legend: "City" }, [radio()]);
const circleInAFieldset = { of: "Radio", part: "radio" } as const;

export const radioLook: LookSpec = [
  ...inlineCardLooks("Radio"),
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const checked = { checked: true };
    return [
      looks(radio(), "background-color", tokens.surface, undefined, { at, scheme }),
      looks(radio(), "box-shadow", tokens.surfaceShadow, undefined, { at, scheme }),
      looks(radio(), "border-top-color", "transparent", undefined, { at, scheme }),
      looks(inAFieldset, "background-color", tokens.neutral, undefined, {
        at: circleInAFieldset,
        scheme,
      }),
      looks(radio(), "color", tokens.foreground, undefined, { at: label, scheme }),
      looks(radio(checked), "background-color", tokens.accent, undefined, { at, scheme }),
      looks(radio(checked), "color", tokens.accentForeground, undefined, { at: icon, scheme }),
      ...[{}, checked].flatMap((props) =>
        (["rest", "focus-visible"] as const).map((state) =>
          looks(radio({ ...props, error: true }), "outline-color", tokens.danger, undefined, {
            at,
            scheme,
            state,
          }),
        ),
      ),
      looks(
        radio({ ...checked, variant: "light" }),
        "background-color",
        mix(tokens.accent, tokens.soft, "transparent"),
        undefined,
        { at, scheme },
      ),
    ];
  }),
  looks(inAFieldset, "box-shadow", "none", undefined, { at: circleInAFieldset }),
  ...[{}, { checked: true }].flatMap((props) => [
    looks(radio(props), "transform", "scale(0.95)", undefined, { at: inner, state: "pressed" }),
    looks(radio({ ...props, disabled: true }), "transform", "none", undefined, {
      at: inner,
      state: "pressed",
    }),
    looks(radio(props), "transform", "none", undefined, {
      at: inner,
      state: "pressed",
      media: { reducedMotion: true },
    }),
  ]),
  looks(radio(), "transition-duration", "100ms", undefined, { at: inner }),
  looks(radio(), "width", "1rem", undefined, { at }),
  looks(radio(), "height", "1rem", undefined, { at }),
  looks(radio(), "border-top-left-radius", "1rem", undefined, { at }),
  looks(radio(), "border-top-width", "1px", undefined, { at }),
  looks(radio({ checked: true }), "width", "6px", undefined, { at: icon }),
  looks(radio({ checked: true }), "height", "6px", undefined, { at: icon }),
  looks(radio(), "font-size", "0.875rem", undefined, { at: label }),
  looks(radio(), "line-height", "1.25rem", undefined, { at: label }),
  looks(radio(), "font-weight", "500", undefined, { at: label }),
  looks(radio(), "cursor", "pointer", undefined, { at }),
  looks(radio({ disabled: true }), "cursor", "not-allowed", undefined, { at }),
  ...["inner", "label"].map((part) =>
    looks(radio({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
      at: { part },
    }),
  ),
  looks(radio(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(radio(), "outline-offset", statuses.focusRingOffset, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(radio({ error: true }), "outline-width", "1px", undefined, { at }),
  looks(radio({ error: true }), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(radio({ error: true }), "outline-offset", "0px", undefined, {
    at,
    state: "focus-visible",
  }),
  looks(radio({ error: true }), "border-top-color", "transparent", undefined, {
    at,
    state: "focus-visible",
  }),
  looks(radio(), "transition-duration", "100ms", undefined, { at: icon }),
  looks(radio(), "transition-property", "opacity, transform", undefined, { at: icon }),
  looks(radio(), "transition-property", "none", undefined, {
    at: icon,
    media: { reducedMotion: true },
  }),
  looks(radio(), "transition-property", "none", undefined, {
    at,
    media: { reducedMotion: true },
  }),
];
