import type * as Library from "#/packages/core/src/index.ts";

export const personaDefaults = {
  Persona: {
    component: '"div"',
    presence: '"none"',
    presenceOnly: "false",
    textAlignment: '"start"',
    textPosition: '"after"',
  },
  PersonaAvatar: { alt: '""' },
  PersonaText: { level: "1" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
