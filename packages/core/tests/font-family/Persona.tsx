import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Persona } = library;

const reads = {
  Persona: [["root", theApps, byTestId("Persona")]],
  PersonaAvatar: [["root", theApps, byTestId("Persona.Avatar")]],
  PersonaPresence: [["root", theApps, byTestId("Persona.Presence")]],
  PersonaText: [["root", theToken, byTestId("Persona.Text")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const personaFontFamily: FontFamilySection = {
  markup: () => (
    <Persona data-testid="Persona">
      <Persona.Avatar data-testid="Persona.Avatar" name="Ada Lovelace" />
      <Persona.Presence data-testid="Persona.Presence" presence="available" />
      <Persona.Text data-testid="Persona.Text">Ada Lovelace</Persona.Text>
    </Persona>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
