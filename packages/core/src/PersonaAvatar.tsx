import * as stylex from "@stylexjs/stylex";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import { Avatar } from "#/src/Avatar.tsx";
import { isGiven } from "#/src/is-given.ts";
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
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";

const styles = stylex.create({ root: { flexShrink: 0 } });

export type PersonaAvatarProps = ElementProps<
  "div",
  typeof styles,
  Omit<AvatarOwnProps, "alt" | "color" | "name" | "radius" | "size"> & {
    /** The `alt` of the picture, and the `title` of the placeholder. Empty unless given, because the name stands beside the avatar, and assistive technology then skips the avatar. */
    alt?: AvatarOwnProps["alt"];
    /** A palette, a palette's shade or any CSS colour. `initials`, a colour that the name gives, unless given. */
    color?: AvatarOwnProps["color"];
    /** Whose picture it is. The `name` of the Persona unless given. */
    name?: AvatarOwnProps["name"];
    /** The corners. The `radius` of the Persona unless given. */
    radius?: AvatarOwnProps["radius"];
    /** The width and the height. The `size` of the Persona unless given. */
    size?: AvatarOwnProps["size"];
  },
  "image" | "placeholder"
>;

const defaults = defaultsOf<PersonaAvatarProps>("PersonaAvatar")({ alt: "" });

export function PersonaAvatar(rawProps: PersonaAvatarProps) {
  const props = withDefaults(defaults, rawProps);
  const persona = usePersona("Persona.Avatar");
  const theme = useTheme();
  const themeRadius = () =>
    themeEntryOf(theme(), "Avatar").defaultProps["radius"] as PersonaAvatarProps["radius"];
  const ownRadius = () => props.radius ?? (isGiven(persona.radius()) ? undefined : themeRadius());
  const name = () => personaName(props.name) ?? persona.name();
  const { root } = createParts("PersonaAvatar", styles, props, {
    keep: ["alt", "color", "name", "radius", "size", "variant"],
    fallback: { "aria-hidden": () => (props.alt ? undefined : "true") },
    carried: persona.carried({ root: "avatar" }),
    wraps: Object.keys(Avatar.classes),
  });
  return (
    <PlacedInPersona place="avatar" radius={ownRadius()}>
      <Avatar
        {...root}
        alt={props.alt}
        color={props.color ?? (name() ? "initials" : undefined)}
        name={name()}
        radius={props.radius ?? persona.radius()}
        size={props.size ?? persona.size() ?? "md"}
        variant={props.variant}
      />
    </PlacedInPersona>
  );
}

PersonaAvatar.classes = stableClassesLike("PersonaAvatar", Avatar.classes);
PersonaAvatar.extend = extend<PersonaAvatarProps>;
PersonaAvatar.withProps = withProps(PersonaAvatar);
