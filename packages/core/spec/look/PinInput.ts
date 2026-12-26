import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const pinInput = (props: PropsOf<"PinInput"> = {}) =>
  fixture("PinInput", { "aria-label": "Code", length: 1, ...props });

const at = { part: "input" };

export const pinInputLook: LookSpec = [
  looks(pinInput(), "width", "38px", undefined, { at }),
  looks(pinInput(), "height", "40px", undefined, { at }),
  looks(pinInput(), "height", "40px", undefined, { at, media: { width: "md" } }),
  looks(pinInput(), "font-size", "18px", undefined, { at }),
  looks(pinInput(), "font-weight", "600", undefined, { at }),
  looks(pinInput(), "letter-spacing", "-0.27px", undefined, { at }),
  looks(pinInput(), "border-top-width", "1px", undefined, { at }),
  looks(pinInput({ error: true }), "border-top-width", "2px", undefined, { at }),
  looks(pinInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  ...schemes.flatMap((scheme) => [
    looks(pinInput(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(pinInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
];
