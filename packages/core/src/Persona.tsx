import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import type { AvatarOwnProps } from "#/src/Avatar.tsx";
import { isRecord } from "#/src/box-mod.ts";
import { safeButtonType } from "#/src/button-behaviour.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import { KeptUntilHydrated } from "#/src/kept-until-hydrated.tsx";
import {
  carrierOf,
  createParts,
  type DefaultValues,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  type WithDefaults,
  withProps,
} from "#/src/parts.ts";
import { PersonaContext, personaName } from "#/src/persona-context.ts";
import type { PersonaPresenceLabels, PersonaPresenceValue } from "#/src/persona-presence.ts";
import { type PersonaSize, personaSizeLengths } from "#/src/persona-size.ts";
import { personaVariables } from "#/src/Persona.variables.ts";
import { PersonaAvatar, type PersonaAvatarProps } from "#/src/PersonaAvatar.tsx";
import { PersonaPresence } from "#/src/PersonaPresence.tsx";
import { PersonaText } from "#/src/PersonaText.tsx";
import { sortedForPersona } from "#/src/placed-in-persona.tsx";
import { pressable } from "#/src/pressable.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const nativeControl = ":is(:enabled, :disabled)";
const textBefore = '[data-text-position="before"] > *';
const textBelow = '[data-text-position="below"] > *';
const textCentred = '[data-text-alignment="center"] > *';

const styles = stylex.create({
  root: {
    "--persona-gap": "0.75rem",
    "--persona-line-height": "1.35",
    "--persona-presence-offset": "min(14.6%, calc(var(--persona-radius) * 0.293))",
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
    backgroundColor: { default: null, [nativeControl]: "transparent" },
    borderWidth: { default: null, [nativeControl]: 0 },
    color: "inherit",
    cursor: { default: null, [pressable.linkOrButton]: tokens["--osechi-cursor-type"] },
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
    touchAction: { default: null, [pressable.linkOrButton]: "manipulation" },
    transform: { default: null, [`${pressable.linkOrButton}:active`]: "scale(0.985)" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "none",
      [pressable.linkOrButton]: {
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
    /** The words a screen reader says for each status, such as `{ available: "Free" }`. English unless given. An empty string says nothing. */
    labels?: PersonaPresenceLabels;
    /** Shows the badge beside the text, with no avatar. */
    presenceOnly?: boolean;
    /** The size of the avatar, the badge and the text. */
    size?: PersonaSize;
    /** Where the text stands from the avatar. */
    textPosition?: "after" | "before" | "below";
    /** How the lines of the text line up. */
    textAlignment?: "start" | "center";
    /** The corners of the avatar. Fully round unless given. The badge stays on the edge of the avatar. */
    radius?: AvatarOwnProps["radius"];
    /** `Persona.Avatar`, `Persona.Presence` and `Persona.Text` in any order, in place of the props above that give the content. The avatar and the badge go to their places, and everything else is the text. */
    children?: JSX.Element;
  },
  "avatar" | "presence" | "text"
>;

const defaults = defaultsOf<PersonaProps>(personaVariables)({
  component: "div",
  size: "md",
  presence: "none",
  presenceOnly: false,
  textPosition: "after",
  textAlignment: "start",
});

function isAvatarProps(avatar: PersonaProps["avatar"]): avatar is PersonaAvatarProps {
  if (!isRecord(avatar) || "$" in avatar) return false;
  const prototype: unknown = Object.getPrototypeOf(avatar);
  return prototype === Object.prototype || prototype === null;
}

type Given = WithDefaults<PersonaProps, DefaultValues<typeof defaults>>;

function Layout(props: {
  readonly parts: Record<"body" | "avatarWrapper", object>;
  readonly body: JSX.Element;
  readonly avatar: JSX.Element;
  readonly presence: JSX.Element;
}) {
  const body = children(() => props.body);
  const avatar = children(() => props.avatar);
  const presence = children(() => props.presence);
  return (
    <>
      <Show when={rendersSomething(body())}>
        <div {...props.parts.body}>{body()}</div>
      </Show>
      <Show when={rendersSomething(avatar())} fallback={presence()}>
        <div {...props.parts.avatarWrapper} data-persona-avatar="">
          {avatar()}
          {presence()}
        </div>
      </Show>
    </>
  );
}

function FromProps(props: {
  readonly given: Given;
  readonly avatar: Given["avatar"];
  readonly parts: Record<"body" | "avatarWrapper", object>;
}) {
  const given = props.given;
  const lines = [
    { level: 1, content: children(() => personaName(given.name)) },
    { level: 2, content: children(() => given.secondaryText) },
    { level: 3, content: children(() => given.tertiaryText) },
    { level: 4, content: children(() => given.quaternaryText) },
  ] as const;
  const element = () => (isAvatarProps(props.avatar) ? undefined : props.avatar);
  const avatarProps = () => (isAvatarProps(props.avatar) ? props.avatar : {});
  return (
    <Layout
      parts={props.parts}
      body={lines.map(({ level, content }) => (
        <Show when={rendersSomething(content())}>
          <PersonaText level={level}>{content()}</PersonaText>
        </Show>
      ))}
      avatar={
        <Show when={!given.presenceOnly}>
          <Show when={rendersSomething(element())} fallback={<PersonaAvatar {...avatarProps()} />}>
            {element()}
          </Show>
        </Show>
      }
      presence={<PersonaPresence presence={given.presence} />}
    />
  );
}

function PersonaRoot(props: { readonly given: Given }) {
  const given = props.given;
  const avatar = createMemo(() => given.avatar);
  const content = children(() => given.children);
  const isComposed = () => {
    const drawn = content();
    return drawn !== undefined && drawn !== null;
  };
  const avatarRadius = () => {
    const own = avatar();
    return !isComposed() && isAvatarProps(own) ? own.radius : undefined;
  };
  const sorted = createMemo(() => sortedForPersona(content.toArray()));
  const { root, part } = createParts(personaVariables, styles, given, {
    keep: [
      "avatar",
      "children",
      "labels",
      "name",
      "presence",
      "presenceOnly",
      "quaternaryText",
      "secondaryText",
      "tertiaryText",
      "textAlignment",
      "textPosition",
    ],
    variables: {
      "persona-gap": () => personaSizeLengths(given.size).gap,
      "persona-presence-size": () => personaSizeLengths(given.size).presence,
      "persona-primary-fz": () => personaSizeLengths(given.size).primary,
      "persona-secondary-fz": () => personaSizeLengths(given.size).secondary,
      "persona-radius": () => avatarRadius() ?? given.radius,
    },
    isPressable: () => isLinkOrButton(given),
    mod: () => ({
      "text-position": given.textPosition,
      "text-alignment": given.textAlignment,
      "presence-only": given.presenceOnly,
    }),
  });
  const type = createMemo(() => safeButtonType(given));
  const parts = { body: part("body"), avatarWrapper: part("avatarWrapper") };
  const outside = () => [...sorted().replaced, ...(given.presenceOnly ? sorted().avatar : [])];
  const Root = dynamic(() => given.renderRoot ?? given.component);
  return (
    <Root {...root} {...type()}>
      <Show
        when={isComposed()}
        fallback={<FromProps given={given} avatar={avatar()} parts={parts} />}
      >
        <Layout
          parts={parts}
          body={sorted().body}
          avatar={given.presenceOnly ? undefined : sorted().avatar}
          presence={sorted().presence}
        />
        <Show when={outside().length > 0}>
          <KeptUntilHydrated>{outside()}</KeptUntilHydrated>
        </Show>
      </Show>
    </Root>
  );
}

export function Persona<T extends ValidComponent = "div">(props: PersonaProps<T>): JSX.Element;
export function Persona(props: PersonaProps): JSX.Element;
export function Persona(rawProps: PersonaProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const context = {
    name: () => personaName(props.name),
    size: () => props.size,
    radius: () => props.radius,
    labels: () => props.labels,
    carried: carrierOf("Persona", props, theme, { passesUnstyled: true }),
  };
  return (
    <PersonaContext value={context}>
      <PersonaRoot given={props} />
    </PersonaContext>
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
Persona.extend = extend<PersonaProps>;
const generic: <T extends ValidComponent = "div">(props: PersonaProps<T>) => JSX.Element = Persona;
Persona.withProps = withProps(generic);
