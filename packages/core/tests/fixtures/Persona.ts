import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const personaFixtures = {
  Persona: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {
      avatar: true,
      children: true,
      secondaryText: true,
      tertiaryText: true,
      quaternaryText: true,
    },
    props: {
      name: "Ada Lovelace",
      secondaryText: "Mathematician",
      tertiaryText: undefined,
      quaternaryText: undefined,
      avatar: undefined,
      children: undefined,
      presence: "available",
    },
    drawnBy: { avatar: "PersonaAvatar", presence: "PersonaPresence", text: "PersonaText" },
  },
  PersonaAvatar: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "AL" },
    carrier: "Persona",
    carrierProps: {},
    wraps: "Avatar",
  },
  PersonaPresence: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { presence: "available" },
    rendersWith: ["presence"],
    carrier: "Persona",
  },
  PersonaText: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Persona",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof personaFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
