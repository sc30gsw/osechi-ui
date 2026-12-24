import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const checkbox = (props: PropsOf<"Checkbox"> = {}) =>
  fixture("Checkbox", { label: "Agree", ...props });

const at = { part: "input" };
const icon = { part: "icon" };
const label = { part: "label" };

export const checkboxLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const checked = { checked: true };
    return [
      looks(checkbox(), "border-top-color", tokens.border, undefined, { at, scheme }),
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
