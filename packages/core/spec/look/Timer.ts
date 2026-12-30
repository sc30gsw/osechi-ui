import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const layout = (control: PropsOf<"Timer.Control"> = { action: "start" }) =>
  fixture("Timer", {}, [
    fixture("Timer.Segment", { type: "seconds" }),
    fixture("Timer.Separator", {}),
    fixture("Timer.Control", control, "Start"),
  ]);

const value = { part: "value" } as const;
const segment = { of: "Timer.Segment", part: "root" } as const;
const separator = { of: "Timer.Separator", part: "root" } as const;
const control = { of: "Timer.Control", part: "root" } as const;

const focused = { at: control, state: "focus-visible" } as const;

export const timerLook: LookSpec = [
  looks(fixture("Timer", {}), "font-size", "1.25rem"),
  looks(fixture("Timer", {}), "column-gap", "0.75rem"),
  looks(fixture("Timer", {}), "font-weight", "700", undefined, { at: value }),
  looks(layout(), "font-weight", "700", undefined, { at: segment }),
  looks(layout(), "opacity", "0.65", undefined, { at: separator }),
  looks(layout(), "height", "1.5rem", undefined, { at: control }),
  looks(layout(), "cursor", "pointer", undefined, { at: control }),
  looks(
    layout({ action: "start", disabled: true }),
    "opacity",
    statuses.disabledOpacity,
    undefined,
    {
      at: control,
    },
  ),
  looks(layout({ action: "start", disabled: true }), "cursor", "not-allowed", undefined, {
    at: control,
  }),
  looks(layout(), "outline-width", statuses.focusRingWidth, undefined, focused),
  looks(layout(), "outline-offset", statuses.focusRingOffset, undefined, focused),
  ...schemes.map((scheme) =>
    looks(layout(), "outline-color", visualReference[scheme].accent, undefined, {
      ...focused,
      scheme,
    }),
  ),
];
