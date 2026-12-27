import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const closeButton = (props: Record<string, unknown> = {}) =>
  fixture("CloseButton", { "aria-label": "Close", ...props });

export const closeButtonLook: LookSpec = [
  looks(closeButton(), "background-color", "transparent"),
  looks(closeButton(), "width", "1.75rem"),
  looks(closeButton(), "height", "1.75rem"),
  looks(closeButton({ size: "xs" }), "width", "1.125rem"),
  looks(closeButton({ size: "sm" }), "width", "1.375rem"),
  looks(closeButton({ size: "lg" }), "width", "2.125rem"),
  looks(closeButton({ size: "xl" }), "width", "2.75rem"),
  looks(closeButton({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(closeButton({ disabled: true }), "pointer-events", "auto"),
  ...[{ disabled: true }, { "data-disabled": true }].flatMap((disabled) => [
    ...(["hover", "pressed"] as const).map((state) =>
      looks(closeButton(disabled), "background-color", "transparent", undefined, { state }),
    ),
    looks(closeButton(disabled), "transform", "none", undefined, { state: "pressed" }),
  ]),
  ...schemes.flatMap((scheme) => [
    looks(closeButton(), "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(closeButton(), "outline-offset", statuses.focusRingOffset, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(closeButton(), "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
