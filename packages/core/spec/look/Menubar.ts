import { looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, State } from "#/spec/format.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";
import { menubar } from "#/spec/menubar-reference.ts";

const target = { of: "MenubarTarget", part: "root" } as const;

const resting = menubar();
const disabled = menubar({}, { target: { disabled: true } });
const opened = menubar({ defaultOpenIndex: 0 });

const at = (
  given: ReturnType<typeof menubar>,
  property: LookProperty,
  value: string,
  rest: { state?: State } & Pick<LookEntry, "scheme" | "media"> = {},
) => looks(given, property, value, undefined, { at: target, ...rest });

const colours = schemes.flatMap((scheme) => {
  const { accent, foreground, neutral, neutralForeground } = visualReference[scheme];
  return [
    at(resting, "background-color", "transparent", { scheme }),
    at(resting, "color", foreground, { scheme }),
    at(resting, "background-color", neutral, { scheme, state: "hover" }),
    at(resting, "background-color", neutral, { scheme, state: "focus-visible" }),
    at(resting, "background-color", mix(neutral, 96, neutralForeground, 4), {
      scheme,
      state: "pressed",
    }),
    at(opened, "background-color", neutral, { scheme }),
    at(disabled, "background-color", "transparent", { scheme, state: "hover" }),
    at(resting, "outline-color", accent, { scheme, state: "focus-visible" }),
  ];
});

export const menubarLook: LookSpec = [
  ...colours,
  looks(resting, "column-gap", "2px"),
  at(resting, "height", "36px"),
  at(resting, "padding-inline-start", "12px"),
  at(resting, "border-top-left-radius", "16px"),
  at(resting, "font-size", "14px"),
  at(resting, "font-weight", "500"),
  at(resting, "transform", statuses.pressedScale, { state: "pressed" }),
  at(resting, "transition-duration", "250ms"),
  at(resting, "transition-property", "none", { media: { reducedMotion: true } }),
  at(resting, "outline-width", statuses.focusRingWidth, { state: "focus-visible" }),
  at(disabled, "opacity", statuses.disabledOpacity),
  at(disabled, "cursor", "not-allowed"),
  at(disabled, "transform", "none", { state: "pressed" }),
];
