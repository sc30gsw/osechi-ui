import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { mix, motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const closeButton = (props: Record<string, unknown> = {}) =>
  fixture("CloseButton", { "aria-label": "Close", ...props });

const disabledWays = [{ disabled: true }, { "data-disabled": true }];

export const closeButtonLook: LookSpec = [
  looks(closeButton({ variant: "transparent" }), "background-color", "transparent"),
  looks(closeButton(), "transform", "scale(0.93)", undefined, { state: "pressed" }),
  looks(closeButton(), "transition-property", "background-color, transform"),
  looks(closeButton(), "transition-duration", `${motion.colour}, ${motion.press}`),
  looks(
    closeButton(),
    "transition-timing-function",
    `${motion.out}, cubic-bezier(0.165, 0.84, 0.44, 1)`,
  ),
  looks(closeButton(), "width", "1.75rem"),
  looks(closeButton(), "height", "1.75rem"),
  looks(closeButton({ size: "xs" }), "width", "1.125rem"),
  looks(closeButton({ size: "sm" }), "width", "1.375rem"),
  looks(closeButton({ size: "lg" }), "width", "2.125rem"),
  looks(closeButton({ size: "xl" }), "width", "2.75rem"),
  looks(closeButton({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(closeButton({ disabled: true }), "pointer-events", "auto"),
  ...disabledWays.map((disabled) =>
    looks(closeButton(disabled), "transform", "none", undefined, { state: "pressed" }),
  ),
  ...schemes.flatMap((scheme) => {
    const { neutral, neutralForeground, muted, foreground } = visualReference[scheme];
    const darker = mix(neutral, 96, neutralForeground, 4);
    return [
      looks(closeButton(), "background-color", neutral, undefined, { scheme }),
      looks(closeButton(), "background-color", darker, undefined, { scheme, state: "hover" }),
      looks(closeButton(), "background-color", darker, undefined, { scheme, state: "pressed" }),
      ...disabledWays.flatMap((disabled) =>
        (["hover", "pressed"] as const).map((state) =>
          looks(closeButton(disabled), "background-color", neutral, undefined, { scheme, state }),
        ),
      ),
      looks(closeButton(), "color", muted, undefined, { scheme }),
      looks(closeButton({ children: "Close" }), "color", foreground, undefined, { scheme }),
      looks(closeButton({ variant: "transparent" }), "color", foreground, undefined, { scheme }),
    ];
  }),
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
