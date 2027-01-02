import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { buttonAttributes, buttonType } from "#/src/button-behaviour.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { PersonaContent } from "#/src/persona-content.tsx";
import { PersonaContext, personaName } from "#/src/persona-context.ts";
import type { PersonaPresenceLabels, PersonaPresenceValue } from "#/src/persona-presence.ts";
import { type PersonaSize, personaSizeLengths } from "#/src/persona-size.ts";
import { personaVariables } from "#/src/Persona.variables.ts";
import { PersonaAvatar, type PersonaAvatarProps } from "#/src/PersonaAvatar.tsx";
import { PersonaPresence } from "#/src/PersonaPresence.tsx";
import { PersonaText } from "#/src/PersonaText.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const nativeControl = ":is(:enabled, :disabled)";
const canPress =
  ':is(:any-link, :enabled:not(fieldset, input, textarea, select, option, optgroup)):not([data-disabled], [aria-disabled="true"])';
const textBefore = '[data-text-position="before"] > *';
const textBelow = '[data-text-position="below"] > *';
const textCentred = '[data-text-alignment="center"] > *';

const styles = stylex.create({
  root: {
    "--persona-gap": "0.75rem",
    "--persona-line-height": "1.35",
    "--persona-presence-size": "0.75rem",
    "--persona-primary-fz": tokens["--osechi-font-size-md"],
    "--persona-radius": "9999px",
    "--persona-secondary-fz": tokens["--osechi-font-size-sm"],
    alignItems: {
      default: "center",
      '[data-text-position="below"][data-text-alignment="start"]': "flex-start",
      '[data-presence-only]:not([data-text-position="below"])': "flex-start",
    },
    appearance: { default: null, [nativeControl]: "none" },
    backgroundColor: "transparent",
    borderWidth: { default: null, [nativeControl]: 0 },
    color: "inherit",
    cursor: { default: null, [canPress]: tokens["--osechi-cursor-type"] },
    display: "flex",
    flexDirection: { default: "row", '[data-text-position="below"]': "column" },
    font: { default: null, [nativeControl]: "inherit" },
    gap: "var(--persona-gap)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: { default: null, [nativeControl]: 0 },
    textAlign: { default: null, [nativeControl]: "start" },
    textDecoration: "none",
    touchAction: { default: null, [canPress]: "manipulation" },
    transform: { default: null, [`${canPress}:active`]: shrinks.to985 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    WebkitTapHighlightColor: "transparent",
  },
  avatarWrapper: {
    display: "inline-flex",
    flexShrink: 0,
    order: { default: -1, [`:is(${textBefore})`]: 0 },
    position: "relative",
  },
  body: {
    alignItems: { default: "flex-start", [`:is(${textCentred})`]: "center" },
    display: "flex",
    flexDirection: "column",
    gap: "0.125rem",
    maxWidth: { default: null, [`:is(${textBelow})`]: "100%" },
    minWidth: 0,
    textAlign: { default: "start", [`:is(${textCentred})`]: "center" },
  },
});

export type PersonaProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The first line, usually the name of the person. The avatar takes its initials and their colour from it. */
    name?: string;
    /** The second line, such as the person's role. */
    secondaryText?: JSX.Element;
    /** The third line. */
    tertiaryText?: JSX.Element;
    /** The fourth line. */
    quaternaryText?: JSX.Element;
    /** The props of the `Avatar`, such as `{ src }`, or an element to show in its place. */
    avatar?: PersonaAvatarProps | JSX.Element;
    /** The badge on the avatar: a status, or an object with a `status`, `outOfOffice` and `processing`. No badge unless given. */
    presence?: PersonaPresenceValue;
    /** The words a screen reader says for each status and for `outOfOffice`, such as `{ available: "Free" }`. English unless given. An empty string says nothing. */
    labels?: PersonaPresenceLabels;
    /** Leaves the avatar out and shows the badge with the text. */
    presenceOnly?: boolean;
    /** The size of the avatar, the badge and the text. `md` unless given. */
    size?: PersonaSize;
    /** Where the text stands from the avatar. `after` unless given. */
    textPosition?: "after" | "before" | "below";
    /** How the lines of the text line up. `start` unless given. */
    textAlignment?: "start" | "center";
    /** The corners of the avatar. Fully round unless given. The badge stays on the edge of the avatar. */
    radius?: AvatarOwnProps["radius"];
    /** The parts, in any order, in place of the lines, `avatar` and `presence`. `name` still names the avatar. Anything but `Persona.Avatar` and `Persona.Presence` is the text, and so is an element that holds one of them. */
    children?: JSX.Element;
  },
  "avatar" | "presence" | "text"
>;

const defaults = defaultsOf<PersonaProps>(personaVariables)({
  component: "div",
  presence: "none",
  presenceOnly: false,
  textPosition: "after",
  textAlignment: "start",
});

const rootVariables = rootVariablesOf(personaVariables, defaults, {
  variables: {
    "persona-gap": (props) => personaSizeLengths(props.size).gap,
    "persona-presence-size": (props) => personaSizeLengths(props.size).presence,
    "persona-primary-fz": (props) => personaSizeLengths(props.size).primary,
    "persona-secondary-fz": (props) => personaSizeLengths(props.size).secondary,
    "persona-radius": "radius",
  },
});

export function Persona<T extends ValidComponent = "div">(props: PersonaProps<T>): JSX.Element;
export function Persona(props: PersonaProps): JSX.Element;
export function Persona(rawProps: PersonaProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root, part } = createParts(personaVariables, styles, props, {
    keep: [
      "avatar",
      "children",
      "labels",
      "name",
      "presence",
      "presenceOnly",
      "quaternaryText",
      "secondaryText",
      "size",
      "tertiaryText",
      "textAlignment",
      "textPosition",
    ],
    ...rootVariables,
    isPressable: () => isLinkOrButton(props),
    mod: () => [
      sizeMod(props.size),
      {
        "text-position": props.textPosition,
        "text-alignment": props.textAlignment,
        "presence-only": props.presenceOnly,
      },
    ],
  });
  const context = {
    name: () => personaName(props.name),
    size: () => props.size,
    radius: () => props.radius,
    labels: () => props.labels,
    carried: carrierOf("Persona", props, theme, { passesUnstyled: true }),
  };
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...buttonAttributes(props, buttonType(props))}>
      <PersonaContext value={context}>
        <PersonaContent
          given={props}
          body={(drawn) => <div {...part("body")}>{drawn()}</div>}
          avatarWrapper={(drawn, style) => (
            <div {...part("avatarWrapper", () => ({ style: style() }))} data-persona-avatar="">
              {drawn()}
            </div>
          )}
        />
      </PersonaContext>
    </Root>
  );
}

Persona.Avatar = PersonaAvatar;
Persona.Presence = PersonaPresence;
Persona.Text = PersonaText;

Persona.classes = {
  root: stableClass("Persona", "root"),
  avatarWrapper: stableClass("Persona", "avatarWrapper"),
  body: stableClass("Persona", "body"),
  avatar: stableClass("Persona", "avatar"),
  presence: stableClass("Persona", "presence"),
  text: stableClass("Persona", "text"),
};
Persona.varsResolver = varsResolverOf(personaVariables, defaults, rootVariables);
Persona.extend = extend<PersonaProps>;
const generic: <T extends ValidComponent = "div">(props: PersonaProps<T>) => JSX.Element = Persona;
Persona.withProps = withProps(generic);
