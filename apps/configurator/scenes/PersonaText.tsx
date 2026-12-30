import { Persona, type PersonaTextProps } from "@osechi/core";

export function Demo(props: PersonaTextProps) {
  return (
    <Persona name="Ada Lovelace">
      <Persona.Avatar />
      <Persona.Text {...props}>Ada Lovelace</Persona.Text>
    </Persona>
  );
}
