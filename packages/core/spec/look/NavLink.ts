import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf, State } from "#/spec/format.ts";
import { mix, motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const navLink = (props: PropsOf<"NavLink"> = {}) =>
  fixture("NavLink", { href: "#nav-link", label: "Reports", ...props });

const description = { part: "description" } as const;

const row = navLink();
const active = navLink({ active: true, description: "Monthly" });
const filled = navLink({ active: true, variant: "filled" });
const rail = navLink({ active: true, variant: "rail" });
const described = navLink({ description: "Monthly" });
const disabled = navLink({ disabled: true });

const colourEntries = schemes.flatMap((scheme): LookEntry[] => {
  const tokens = visualReference[scheme];
  const at = (
    given: Parameters<typeof looks>[0],
    property: LookProperty,
    value: string,
    state?: State,
  ) => looks(given, property, value, undefined, { scheme, ...(state && { state }) });
  const [accentShare, foregroundShare] = tokens.softForeground;
  const softText = mix(tokens.accent, accentShare, tokens.foreground, foregroundShare);
  const pressed = mix(tokens.neutral, 96, tokens.neutralForeground, 4);
  return [
    at(row, "background-color", "transparent"),
    at(row, "color", tokens.foreground),
    at(row, "background-color", tokens.neutral, "hover"),
    looks(described, "color", tokens.foreground, undefined, { scheme, at: description }),
    at(row, "background-color", pressed, "pressed"),
    at(active, "background-color", mix(tokens.accent, tokens.softHover, "transparent"), "pressed"),
    at(rail, "background-color", pressed, "pressed"),
    at(disabled, "background-color", "transparent"),
    at(disabled, "color", tokens.foreground),
    at(active, "background-color", mix(tokens.accent, tokens.soft, "transparent")),
    at(active, "background-color", mix(tokens.accent, tokens.softHover, "transparent"), "hover"),
    at(active, "color", softText),
    looks(active, "color", softText, undefined, { scheme, at: description }),
    at(filled, "background-color", tokens.accent),
    at(filled, "color", tokens.accentForeground),
    at(rail, "background-color", tokens.neutral),
    at(rail, "background-color", pressed, "hover"),
    at(rail, "color", tokens.foreground),
    looks(rail, "background-color", tokens.accent, undefined, { scheme, pseudo: "::before" }),
    at(row, "outline-color", tokens.accent, "focus-visible"),
    at(row, "outline-width", statuses.focusRingWidth, "focus-visible"),
    at(row, "outline-offset", statuses.focusRingOffset, "focus-visible"),
  ];
});

const sizeEntries = (
  [
    [undefined, "0.375rem", "0.5rem", "0.75rem", "0.875rem", "0.75rem"],
    ["xs", "0.25rem", "0.375rem", "0.625rem", "0.75rem", "0.6875rem"],
    ["md", "0.5rem", "0.625rem", "0.875rem", "1rem", "0.875rem"],
  ] as const
).flatMap(([size, block, inline, gap, text, small]) => {
  const given = navLink({ description: "", ...(size && { size }) });
  return [
    looks(given, "padding-top", block),
    looks(given, "padding-inline-start", inline),
    looks(given, "column-gap", gap),
    looks(given, "font-size", text),
    looks(given, "font-size", small, undefined, { at: description }),
  ];
});

export const navLinkLook: LookSpec = [
  ...colourEntries,
  ...sizeEntries,
  looks(row, "font-weight", "500", undefined, { at: { part: "label" } }),
  looks(described, "font-weight", "400", undefined, { at: description }),
  looks(row, "height", "2.25rem"),
  looks(row, "border-top-left-radius", "1rem"),
  looks(rail, "border-top-left-radius", "0px"),
  looks(row, "transform", "scale(0.98)", undefined, { state: "pressed" }),
  looks(row, "transition-property", "transform, background-color"),
  looks(row, "transition-duration", `${motion.press}, ${motion.colour}`),
  looks(row, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(disabled, "opacity", statuses.disabledOpacity),
  looks(disabled, "pointer-events", "none"),
];
