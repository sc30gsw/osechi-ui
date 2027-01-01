import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const ink = (props: Record<string, unknown> = {}) =>
  fixture("ColorInput", {
    "aria-label": "Ink",
    defaultValue: "#ff0000",
    saturationLabel: "Shade",
    hueLabel: "Hue",
    ...props,
  });

const opened = ink({ popoverProps: { opened: true, withinPortal: false } });
const at = { part: "input" };
const dropdown = { part: "dropdown" };

export const colorInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(ink(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(ink(), "background-color", visualReference[scheme].surface, undefined, { at, scheme }),
    looks(opened, "background-color", visualReference[scheme].overlay, undefined, {
      at: dropdown,
      scheme,
    }),
  ]),
  looks(ink(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(ink(), "cursor", "text", undefined, { at }),
  looks(ink(), "width", "18px", undefined, { at: { part: "colorPreview" } }),
  looks(ink({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(ink({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened, "padding-top", "8px", undefined, { at: dropdown }),
];
