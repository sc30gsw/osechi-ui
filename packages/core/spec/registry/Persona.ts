import { personaLook } from "#/spec/look/Persona.ts";
import { personaSpec } from "#/spec/Persona.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const personaRows = {
  Persona: { function: { written: personaSpec }, look: { written: personaLook } },
  PersonaAvatar: { coveredBy: "Persona" },
  PersonaPresence: { coveredBy: "Persona" },
  PersonaText: { coveredBy: "Persona" },
} as const satisfies RegistryRows;

type Own = typeof personaRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
