import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const control = (props: PropsOf<"Switch"> = {}) => fixture("Switch", { label: "Wi-Fi", ...props });

const at = { part: "track" };
const thumb = { part: "thumb" };
const label = { part: "label" };

export const switchLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const on = { checked: true };
    return [
      looks(control(), "background-color", tokens.neutral, undefined, { at, scheme }),
      looks(control(), "color", tokens.foreground, undefined, { at: label, scheme }),
      looks(control(on), "background-color", tokens.accent, undefined, { at, scheme }),
      looks(control(), "background-color", "white", undefined, { at: thumb, scheme }),
      looks(control(on), "background-color", tokens.accentForeground, undefined, {
        at: thumb,
        scheme,
      }),
      looks(control(on), "color", tokens.accent, undefined, { at: thumb, scheme }),
      looks(
        control({ disabled: true }),
        "background-color",
        mix(tokens.foreground, 20, "transparent"),
        undefined,
        { at: thumb, scheme },
      ),
    ];
  }),
  looks(control(), "height", "1.25rem", undefined, { at }),
  looks(control(), "width", "2.5rem", undefined, { at }),
  looks(control(), "height", "1rem", undefined, { at: thumb }),
  looks(control(), "width", "1.375rem", undefined, { at: thumb }),
  looks(control({ size: "xs" }), "width", "1.03125rem", undefined, { at: thumb }),
  looks(control({ size: "md" }), "width", "1.71875rem", undefined, { at: thumb }),
  looks(control(), "font-size", "0.875rem", undefined, { at: label }),
  looks(control(), "line-height", "1.25rem", undefined, { at: label }),
  looks(control(), "font-weight", "500", undefined, { at: label }),
  looks(control(), "cursor", "pointer", undefined, { at: label }),
  looks(control({ disabled: true }), "cursor", "not-allowed", undefined, { at: label }),
  looks(control(), "transition-duration", "250ms", undefined, { at }),
  looks(control(), "transition-duration", "300ms", undefined, { at: thumb }),
  ...["track", "label"].map((part) =>
    looks(control({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
      at: { part },
    }),
  ),
  looks(control({ disabled: true, checked: true }), "opacity", "0.4", undefined, { at: thumb }),
  ...[at, thumb].map((part) =>
    looks(control(), "transition-property", "none", undefined, {
      at: part,
      media: { reducedMotion: true },
    }),
  ),
];
