import { looks, testColours } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, State } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";
import { everyPart, type Member } from "#/spec/menu-reference.ts";

type Case = ReturnType<typeof everyPart>;

function at(
  fixture: Case,
  of: Member,
  property: LookProperty,
  value: string,
  {
    part = "root",
    state = "rest",
    ...rest
  }: { part?: string; state?: State } & Pick<LookEntry, "scheme" | "media"> = {},
): LookEntry {
  return looks(fixture, property, value, undefined, { at: { of, part }, state, ...rest });
}

const { salmon } = testColours;
const navy = "rgb(0, 0, 128)";
const white = "rgb(255, 255, 255)";
const resting = everyPart({}, { closeOnItemClick: false });
const oneLine = everyPart({ MenuItem: { description: undefined } });
const disabled = everyPart({ MenuItem: { disabled: true } });
const coloured = everyPart({ MenuItem: { color: salmon } });
const filled = everyPart(
  {
    MenuItem: { color: navy },
    MenuCheckboxItem: { color: navy },
    MenuRadioItem: { color: navy },
  },
  { variant: "filled" },
);
const filledAndOff = everyPart(
  { MenuCheckboxItem: { disabled: true }, MenuRadioItem: { disabled: true } },
  { variant: "filled" },
);
const clear = "rgba(0, 0, 0, 0)";
const separator = {
  light: "oklch(92% 0.004 286.32)",
  dark: "oklch(25% 0.006 286.033)",
} as const;

const colours = schemes.flatMap((scheme) => {
  const { foreground, muted, neutral, overlayShadow, surface } = visualReference[scheme];
  return [
    at(resting, "MenuDropdown", "background-color", surface, { scheme }),
    at(resting, "MenuDropdown", "box-shadow", overlayShadow, { scheme }),
    at(resting, "MenuItem", "background-color", clear, { scheme }),
    at(resting, "MenuItem", "color", foreground, { scheme }),
    at(resting, "MenuItem", "color", muted, { scheme, part: "description" }),
    at(resting, "MenuCheckboxItem", "color", foreground, { scheme }),
    at(resting, "MenuCheckboxItem", "color", muted, { scheme, part: "indicator" }),
    at(resting, "MenuRadioItem", "color", muted, { scheme, part: "indicator" }),
    at(filledAndOff, "MenuCheckboxItem", "color", muted, {
      scheme,
      part: "indicator",
      state: "hover",
    }),
    at(filledAndOff, "MenuRadioItem", "color", muted, {
      scheme,
      part: "indicator",
      state: "hover",
    }),
    at(resting, "MenuCheckboxItem", "background-color", neutral, { scheme, state: "hover" }),
    at(resting, "MenuItem", "background-color", neutral, { scheme, state: "hover" }),
    at(resting, "MenuItem", "background-color", neutral, { scheme, state: "pressed" }),
    at(disabled, "MenuItem", "background-color", clear, { scheme, state: "hover" }),
    at(resting, "MenuLabel", "color", muted, { scheme }),
    at(resting, "MenuDivider", "background-color", separator[scheme], { scheme }),
  ];
});

export const menuLook: LookSpec = [
  ...colours,
  at(resting, "MenuDropdown", "border-top-width", "0px"),
  at(resting, "MenuDropdown", "border-top-left-radius", "22px"),
  at(resting, "MenuDropdown", "padding-top", "6px"),
  at(resting, "MenuDropdown", "width", "220px"),
  at(resting, "MenuItem", "border-top-left-radius", "16px"),
  at(resting, "MenuItem", "font-size", "14px"),
  at(oneLine, "MenuItem", "height", "36px"),
  at(resting, "MenuItem", "padding-top", "6px"),
  at(resting, "MenuItem", "padding-inline-start", "10px"),
  at(resting, "MenuItem", "column-gap", "12px"),
  at(resting, "MenuItem", "font-size", "12px", { part: "description" }),
  at(resting, "MenuItem", "transition-duration", "250ms"),
  at(resting, "MenuItem", "transform", "matrix(0.98, 0, 0, 0.98, 0, 0)", { state: "pressed" }),
  at(resting, "MenuItem", "transition-property", "none", { media: { reducedMotion: true } }),
  at(disabled, "MenuItem", "transform", "none", { state: "pressed" }),
  at(disabled, "MenuItem", "cursor", "not-allowed"),
  at(disabled, "MenuItem", "opacity", statuses.disabledOpacity),
  at(coloured, "MenuItem", "color", salmon),
  at(filled, "MenuItem", "background-color", navy, { state: "hover" }),
  at(filled, "MenuItem", "outline-offset", statuses.focusRingOffset),
  ...(["MenuCheckboxItem", "MenuRadioItem"] as const).flatMap((of) => [
    at(filled, of, "color", white, { part: "indicator", state: "hover" }),
    at(resting, of, "height", "36px"),
    at(resting, of, "border-top-left-radius", "16px"),
    at(resting, of, "transform", "matrix(0.98, 0, 0, 0.98, 0, 0)", { state: "pressed" }),
    at(resting, of, "width", "16px", { part: "indicator" }),
    at(resting, of, "height", "16px", { part: "indicator" }),
    at(resting, of, "transition-duration", "250ms", { part: "indicator" }),
    at(resting, of, "transition-property", "none", {
      part: "indicator",
      media: { reducedMotion: true },
    }),
  ]),
  at(resting, "MenuLabel", "font-size", "12px"),
  at(resting, "MenuLabel", "font-weight", "500"),
  at(resting, "MenuDivider", "height", "1px"),
];
