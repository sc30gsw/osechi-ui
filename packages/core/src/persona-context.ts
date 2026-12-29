import { createContext } from "solid-js";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";
import type { PersonaPresenceLabels } from "#/src/persona-presence.ts";
import type { PersonaSize } from "#/src/persona-size.ts";

type PersonaContextValue = {
  readonly name: () => string | undefined;
  readonly size: () => PersonaSize | undefined;
  readonly radius: () => AvatarOwnProps["radius"];
  readonly labels: () => PersonaPresenceLabels | undefined;
  readonly carried: Carrier<"avatar" | "presence" | "text">;
};

export const PersonaContext = createContext<PersonaContextValue | null>(null);

export const usePersona = requiredContext(PersonaContext, "Persona");

export function personaName(name: unknown): string | undefined {
  return typeof name === "string" && name.trim() !== "" ? name : undefined;
}
