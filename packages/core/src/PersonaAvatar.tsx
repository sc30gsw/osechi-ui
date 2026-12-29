import * as stylex from "@stylexjs/stylex";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import { Avatar } from "#/src/Avatar.tsx";
import { personaName, usePersona } from "#/src/persona-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { PlacedInPersona } from "#/src/placed-in-persona.tsx";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({ root: { flexShrink: 0 } });

export type PersonaAvatarProps = ElementProps<
  "div",
  typeof styles,
  AvatarOwnProps,
  "image" | "placeholder"
>;

const defaults = defaultsOf<PersonaAvatarProps>("PersonaAvatar")({ alt: "" });

export function PersonaAvatar(rawProps: PersonaAvatarProps) {
  const props = withDefaults(defaults, rawProps);
  const persona = usePersona("Persona.Avatar");
  const name = () => personaName(props.name) ?? persona.name();
  const { root } = createParts("PersonaAvatar", styles, props, {
    keep: ["alt", "color", "name", "radius", "size", "variant"],
    fallback: { "aria-hidden": () => (props.alt ? undefined : "true") },
    carried: persona.carried({ root: "avatar" }),
    wraps: Object.keys(Avatar.classes),
  });
  return (
    <PlacedInPersona place="avatar">
      <Avatar
        {...root}
        alt={props.alt}
        color={props.color ?? (name() ? "initials" : undefined)}
        name={name()}
        radius={props.radius ?? persona.radius()}
        size={props.size ?? persona.size()}
        variant={props.variant}
      />
    </PlacedInPersona>
  );
}

PersonaAvatar.classes = stableClassesLike("PersonaAvatar", Avatar.classes);
PersonaAvatar.extend = extend<PersonaAvatarProps>;
PersonaAvatar.withProps = withProps(PersonaAvatar);
