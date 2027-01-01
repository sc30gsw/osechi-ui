import { looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

type Drawn = { readonly error?: string; readonly disabled?: boolean };

const at = { part: "input" };

export function pickerInputLooks(drawn: (given: Drawn) => LookEntry["fixture"]): LookSpec {
  return [
    ...schemes.flatMap((scheme) => [
      looks(drawn({}), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
      looks(drawn({}), "background-color", visualReference[scheme].surface, undefined, {
        at,
        scheme,
      }),
      looks(drawn({}), "background-color", visualReference[scheme].neutral, undefined, {
        at,
        scheme,
        state: "pressed",
      }),
    ]),
    looks(drawn({}), "height", "40px", undefined, { at }),
    looks(drawn({}), "height", "36px", undefined, { at, media: { width: "md" } }),
    looks(drawn({ error: "Too late" }), "outline-width", "1px", undefined, { at }),
    looks(drawn({}), "outline-width", statuses.focusRingWidth, undefined, {
      at,
      state: "focus-visible",
    }),
    looks(drawn({}), "outline-color", visualReference.light.accent, undefined, {
      at,
      state: "focus-visible",
    }),
    looks(drawn({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  ];
}
