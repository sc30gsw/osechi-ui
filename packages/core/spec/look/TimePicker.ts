import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const timePicker = (props: PropsOf<"TimePicker"> = {}) =>
  fixture("TimePicker", {
    label: "Start",
    hoursInputLabel: "Hours",
    minutesInputLabel: "Minutes",
    ...props,
  });

const at = { part: "input" };

const opened = (props: PropsOf<"TimePicker"> = {}) =>
  timePicker({
    withDropdown: true,
    popoverProps: { opened: true, withinPortal: false },
    ...props,
  });

const rows = [
  { fixture: opened(), at: { part: "control" } },
  { fixture: opened({ presets: ["10:00"] }), at: { part: "presetControl" } },
] as const;

const rowLook = {
  "border-start-start-radius": "16px",
  height: "36px",
  "padding-inline-start": "8px",
  "transition-duration": "250ms",
  "transition-property": "transform",
} as const satisfies Partial<Record<LookProperty, string>>;

export const timePickerLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(timePicker(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(timePicker(), "background-color", visualReference[scheme].surface, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(timePicker(), "height", "40px", undefined, { at }),
  looks(timePicker(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(timePicker({ error: "Too late" }), "outline-width", "1px", undefined, { at }),
  looks(timePicker(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(timePicker(), "outline-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(
    timePicker({ variant: "filled" }),
    "outline-color",
    visualReference.light.accent,
    undefined,
    { at, state: "focus-visible" },
  ),
  looks(timePicker({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  ...rows.flatMap(({ fixture: shown, at: row }) => [
    ...Object.entries(rowLook).map(([property, value]) =>
      looks(shown, property as LookProperty, value, undefined, { at: row }),
    ),
    looks(shown, "transform", "scale(0.98)", undefined, { at: row, state: "pressed" }),
    looks(shown, "transition-property", "none", undefined, {
      at: row,
      media: { reducedMotion: true },
    }),
    ...schemes.flatMap((scheme) =>
      (["hover", "pressed"] as const).map((state) =>
        looks(shown, "background-color", visualReference[scheme].neutral, undefined, {
          at: row,
          scheme,
          state,
        }),
      ),
    ),
  ]),
];
