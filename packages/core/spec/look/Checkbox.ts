import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { fieldReference, mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const checkbox = (props: PropsOf<"Checkbox"> = {}) =>
  fixture("Checkbox", { label: "Agree", ...props });

const at = { part: "input" };
const icon = { part: "icon" };
const inner = { part: "inner" };
const label = { part: "label" };
const wrong = { error: true } as const;

const indicator = (props: PropsOf<"CheckboxIndicator"> = {}) => fixture("CheckboxIndicator", props);
const card = (props: PropsOf<"CheckboxCard"> = {}) => fixture("CheckboxCard", props, "Bus");
const inAFieldset = fixture("Fieldset", { legend: "Extras" }, [checkbox()]);
const boxInAFieldset = { of: "Checkbox", part: "input" } as const;

export const checkboxLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const checked = { checked: true };
    return [
      looks(checkbox(), "background-color", tokens.surface, undefined, { at, scheme }),
      looks(checkbox(), "box-shadow", tokens.surfaceShadow, undefined, { at, scheme }),
      looks(checkbox(), "border-top-color", "transparent", undefined, { at, scheme }),
      looks(checkbox(wrong), "outline-color", fieldReference[scheme].danger, undefined, {
        at,
        scheme,
      }),
      looks(checkbox(wrong), "outline-color", fieldReference[scheme].danger, undefined, {
        at,
        scheme,
        state: "focus-visible",
      }),
      looks(inAFieldset, "background-color", tokens.neutral, undefined, {
        at: boxInAFieldset,
        scheme,
      }),
      looks(indicator(), "background-color", tokens.surface, undefined, { scheme }),
      looks(indicator(), "box-shadow", tokens.surfaceShadow, undefined, { scheme }),
      looks(
        fixture("CheckboxCard", {}, [indicator()]),
        "background-color",
        tokens.neutral,
        undefined,
        { at: { of: "Checkbox.Indicator", part: "root" }, scheme },
      ),
      looks(card(), "background-color", tokens.surface, undefined, { scheme }),
      looks(card(), "box-shadow", tokens.surfaceShadow, undefined, { scheme }),
      looks(card(), "background-color", mix(tokens.surface, 90, tokens.foreground, 2), undefined, {
        scheme,
        state: "hover",
      }),
      looks(
        card(checked),
        "background-color",
        mix(tokens.accent, tokens.soft, "transparent"),
        undefined,
        {
          scheme,
        },
      ),
      looks(card(checked), "border-top-color", tokens.accent, undefined, { scheme }),
      looks(checkbox(), "color", tokens.foreground, undefined, { at: label, scheme }),
      looks(checkbox(checked), "background-color", tokens.accent, undefined, { at, scheme }),
      looks(checkbox(checked), "color", tokens.accentForeground, undefined, { at: icon, scheme }),
      looks(
        checkbox({ ...checked, variant: "light" }),
        "background-color",
        mix(tokens.accent, tokens.soft, "transparent"),
        undefined,
        { at, scheme },
      ),
    ];
  }),
  looks(checkbox(wrong), "outline-width", "1px", undefined, { at }),
  looks(checkbox(wrong), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  ...[checkbox, indicator].flatMap((shown) => {
    const [box, tick] = shown === checkbox ? [at, icon] : [{ part: "root" }, icon];
    return ([false, true] as const).flatMap((checked) => [
      looks(
        shown({ checked }),
        "box-shadow",
        `inset 0 0 0 ${checked ? 0 : 8}px ${visualReference.light.surface}`,
        undefined,
        {
          at: box,
          pseudo: "::before",
        },
      ),
      looks(shown({ checked }), "background-color", "transparent", undefined, {
        at: box,
        pseudo: "::before",
      }),
      looks(shown({ checked }), "stroke-dashoffset", checked ? "0" : "15.4", undefined, {
        at: tick,
      }),
      looks(shown({ checked }), "transition-property", "none", undefined, {
        at: tick,
        media: { reducedMotion: true },
      }),
    ]);
  }),
  looks(inAFieldset, "box-shadow", "none", undefined, { at: boxInAFieldset }),
  looks(card(), "border-top-left-radius", "1.5rem"),
  looks(card(), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(checkbox(), "transform", "scale(0.95)", undefined, { at: inner, state: "pressed" }),
  looks(checkbox({ disabled: true }), "transform", "none", undefined, {
    at: inner,
    state: "pressed",
  }),
  looks(checkbox(), "transform", "none", undefined, {
    at: inner,
    state: "pressed",
    media: { reducedMotion: true },
  }),
  looks(checkbox(), "transition-duration", "100ms", undefined, { at: inner }),
  looks(checkbox(), "width", "1rem", undefined, { at }),
  looks(checkbox(), "height", "1rem", undefined, { at }),
  looks(checkbox(), "border-top-left-radius", "0.375rem", undefined, { at }),
  looks(checkbox(), "border-top-width", "1px", undefined, { at }),
  looks(checkbox(), "font-size", "0.875rem", undefined, { at: label }),
  looks(checkbox(), "line-height", "1.25rem", undefined, { at: label }),
  looks(checkbox(), "font-weight", "500", undefined, { at: label }),
  looks(checkbox(), "cursor", "pointer", undefined, { at }),
  looks(checkbox({ disabled: true }), "cursor", "not-allowed", undefined, { at }),
  ...["inner", "label"].map((part) =>
    looks(checkbox({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
      at: { part },
    }),
  ),
  looks(checkbox(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(checkbox(), "outline-offset", statuses.focusRingOffset, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(checkbox(), "transition-property", "none", undefined, {
    at,
    media: { reducedMotion: true },
  }),
];
