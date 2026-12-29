import { Persona, type PersonaAvatarProps } from "@osechi/core";

export function Demo(props: PersonaAvatarProps) {
  return (
    <Persona name="Ada Lovelace">
      <Persona.Avatar {...props} />
      <Persona.Text>Ada Lovelace</Persona.Text>
    </Persona>
  );
}
