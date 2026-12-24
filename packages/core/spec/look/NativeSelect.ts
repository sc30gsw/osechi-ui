import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const nativeSelect = (props: Record<string, unknown> = {}) =>
  fixture("NativeSelect", { "aria-label": "City", data: ["Tokyo", "Osaka"], ...props });

const at = { part: "input" };

export const nativeSelectLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(nativeSelect(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(nativeSelect(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(nativeSelect(), "height", "40px", undefined, { at }),
  looks(nativeSelect(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(nativeSelect(), "cursor", "pointer", undefined, { at }),
  looks(nativeSelect({ error: "Pick one" }), "border-top-width", "2px", undefined, { at }),
  looks(nativeSelect({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
];
