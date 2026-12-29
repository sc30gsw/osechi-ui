import { Persona, type PersonaPresenceProps } from "@osechi/core";

export function Demo(props: PersonaPresenceProps) {
  return (
    <Persona name="Ada Lovelace">
      <Persona.Avatar />
      <Persona.Presence {...props} />
      <Persona.Text>Ada Lovelace</Persona.Text>
    </Persona>
  );
}
