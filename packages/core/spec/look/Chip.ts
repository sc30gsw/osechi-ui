import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const chip = (props: PropsOf<"Chip"> = {}) => fixture("Chip", props, "Tea");

const at = { part: "label" };

export const chipLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const on = { checked: true };
    return [
      looks(chip(), "background-color", tokens.neutral, undefined, { at, scheme }),
      looks(chip(), "color", tokens.foreground, undefined, { at, scheme }),
      looks(chip(on), "background-color", tokens.accent, undefined, { at, scheme }),
      looks(chip(on), "color", tokens.accentForeground, undefined, { at, scheme }),
      looks(chip({ ...on, variant: "outline" }), "color", tokens.foreground, undefined, {
        at,
        scheme,
      }),
    ];
  }),
  looks(chip(), "height", "1.75rem", undefined, { at }),
  looks(chip({ size: "xs" }), "height", "1.5rem", undefined, { at }),
  looks(chip({ size: "md" }), "height", "2rem", undefined, { at }),
  looks(chip({ size: "lg" }), "height", "2.25rem", undefined, { at }),
  looks(chip({ size: "xl" }), "height", "2.5rem", undefined, { at }),
  looks(chip(), "font-size", "0.875rem", undefined, { at }),
  looks(chip(), "font-weight", "500", undefined, { at }),
  looks(chip(), "padding-inline-start", "1.25rem", undefined, { at }),
  looks(chip({ checked: true }), "padding-inline-start", "0.625rem", undefined, { at }),
  looks(chip({ checked: true, icon: null }), "padding-inline-start", "1.25rem", undefined, { at }),
  looks(chip(), "cursor", "pointer", undefined, { at }),
  looks(chip({ disabled: true }), "cursor", "not-allowed", undefined, { at }),
  looks(chip({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(chip(), "transition-duration", "250ms, 100ms, 100ms", undefined, { at }),
  looks(chip(), "transition-property", "none", undefined, { at, media: { reducedMotion: true } }),
];
