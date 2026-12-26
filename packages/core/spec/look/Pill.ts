import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const pill = (props: PropsOf<"Pill"> = {}) => fixture("Pill", props, "Solid");

const focused = pill({ draggable: "true", tabindex: 0 });

export const pillLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { neutral, neutralForeground, surface, foreground, accent } = visualReference[scheme];
    return [
      looks(pill(), "background-color", neutral, undefined, { scheme }),
      looks(pill(), "color", neutralForeground, undefined, { scheme }),
      looks(pill({ variant: "contrast" }), "background-color", surface, undefined, { scheme }),
      looks(pill({ variant: "contrast" }), "color", foreground, undefined, { scheme }),
      looks(focused, "outline-color", accent, undefined, { scheme, state: "focus-visible" }),
    ];
  }),
  looks(pill(), "font-size", "0.75rem"),
  looks(pill(), "font-weight", "500"),
  looks(pill(), "height", "1.375rem"),
  looks(pill(), "padding-inline-start", "0.5rem"),
  looks(pill(), "border-top-left-radius", "9999px"),
  looks(pill({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(focused, "outline-width", statuses.focusRingWidth, undefined, { state: "focus-visible" }),
  looks(focused, "outline-offset", statuses.focusRingOffset, undefined, {
    state: "focus-visible",
  }),
  looks(pill(), "transition-duration", motion.colour),
  looks(pill(), "transition-timing-function", motion.smooth),
  {
    fixture: pill(),
    media: { reducedMotion: true },
    property: "transition-property",
    value: "none",
    status: "holds",
  },
];
