import { looks } from "#/spec/fixtures.ts";
import type { LookFixture, LookSpec, Props } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const persona = (props: Props = {}): LookFixture => ({
  component: "Persona",
  unbuilt: { name: "Ada", secondaryText: "Writer", ...props },
});

const badgeColours = {
  light: {
    available: "oklch(0.7329 0.1935 150.81)",
    away: "oklch(0.7819 0.1585 72.33)",
    "do-not-disturb": "oklch(0.6532 0.2328 25.74)",
    blocked: "oklch(0.6532 0.2328 25.74)",
    "out-of-office": "oklch(0.591 0.2793 322.9)",
    offline: "oklch(0.5517 0.0138 285.94)",
    unknown: "oklch(0.5517 0.0138 285.94)",
  },
  dark: {
    available: "oklch(0.7329 0.1935 150.81)",
    away: "oklch(0.8203 0.1388 76.34)",
    "do-not-disturb": "oklch(0.594 0.1967 24.63)",
    blocked: "oklch(0.594 0.1967 24.63)",
    "out-of-office": "oklch(0.667 0.295 322.15)",
    offline: "oklch(0.705 0.015 286.07)",
    unknown: "oklch(0.705 0.015 286.07)",
  },
};
const filled = ["available", "away", "do-not-disturb"];

const link = persona({ component: "a", href: "#ada" });
const badge = { of: "PersonaPresence", part: "root" } as const;
const firstLine = { of: "PersonaText", part: "root" } as const;

const guest = (props: Props = {}) => persona({ name: undefined, ...props });

export const personaLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    return [
      looks(persona(), "color", tokens.foreground, undefined, { at: firstLine, scheme }),
      looks(guest(), "color", tokens.muted, undefined, { at: firstLine, scheme }),
      looks(persona({ presence: "busy" }), "background-color", tokens.danger, undefined, {
        at: badge,
        scheme,
      }),
      ...Object.entries(badgeColours[scheme]).map(([presence, colour]) =>
        looks(
          persona({ presence }),
          filled.includes(presence) ? "background-color" : "color",
          colour,
          undefined,
          { at: badge, scheme },
        ),
      ),
      ...(
        [
          ["outline-style", "solid"],
          ["outline-width", statuses.focusRingWidth],
          ["outline-offset", statuses.focusRingOffset],
          ["outline-color", tokens.accent],
        ] as const
      ).map(([property, value]) =>
        looks(link, property, value, undefined, { scheme, state: "focus-visible" }),
      ),
    ];
  }),
  looks(
    persona({ presence: "busy" }),
    "box-shadow",
    `0 0 0 2px ${visualReference.light.background}`,
    undefined,
    { at: badge, scheme: "light" },
  ),
  looks(persona(), "font-weight", "500", undefined, { at: firstLine }),
  looks(guest(), "font-weight", "400", undefined, { at: firstLine }),
  looks(persona(), "font-size", "1rem", undefined, { at: firstLine }),
  looks(guest(), "font-size", "0.875rem", undefined, { at: firstLine }),
  looks(persona(), "column-gap", "0.75rem"),
  looks(link, "outline-style", "none"),
  looks(link, "transform", "scale(0.985)", undefined, { state: "pressed" }),
  looks(persona(), "transform", "none", undefined, { state: "pressed" }),
];
