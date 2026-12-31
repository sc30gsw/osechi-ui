import type { JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import { isRecord } from "#/src/box-mod.ts";
import { isHeadlessLook } from "#/src/headless-look.ts";
import { KeptUntilHydrated } from "#/src/kept-until-hydrated.tsx";
import { personaName } from "#/src/persona-context.ts";
import type { PersonaProps } from "#/src/Persona.tsx";
import { personaVariables } from "#/src/Persona.variables.ts";
import { PersonaAvatar, type PersonaAvatarProps } from "#/src/PersonaAvatar.tsx";
import { PersonaPresence } from "#/src/PersonaPresence.tsx";
import { PersonaText } from "#/src/PersonaText.tsx";
import { radiusOfThePlaced, sortedForPersona } from "#/src/placed-in-persona.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import { isContent } from "#/src/sole-element.ts";
import { cssValue } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";

type Holders = {
  readonly body: (drawn: () => JSX.Element) => JSX.Element;
  readonly avatarWrapper: (
    drawn: () => JSX.Element,
    style: () => JSX.CSSProperties | undefined,
  ) => JSX.Element;
};

const isServerNode = (value: object) => "$" in value;

function isAvatarProps(avatar: PersonaProps["avatar"]): avatar is PersonaAvatarProps {
  if (!isRecord(avatar) || isServerNode(avatar)) return false;
  const prototype: unknown = Object.getPrototypeOf(avatar);
  return prototype === Object.prototype || prototype === null;
}

function Layout(props: {
  readonly holders: Holders;
  readonly body: JSX.Element;
  readonly avatar: JSX.Element;
  readonly presence: JSX.Element;
}) {
  const theme = useTheme();
  const body = children(() => props.body);
  const avatar = children(() => props.avatar);
  const presence = children(() => props.presence);
  const hasText = () => body.toArray().some(isContent);
  const isHeadless = isHeadlessLook();
  const ownRadius = () => {
    const radius = radiusOfThePlaced(avatar.toArray());
    return radius === undefined || isHeadless
      ? undefined
      : { "--persona-radius": cssValue(personaVariables.rows["persona-radius"], radius, theme()) };
  };
  return (
    <>
      <Show when={hasText()} fallback={body()}>
        {props.holders.body(body)}
      </Show>
      <Show when={rendersSomething(avatar())} fallback={presence()}>
        {props.holders.avatarWrapper(
          () => (
            <>
              {avatar()}
              {presence()}
            </>
          ),
          ownRadius,
        )}
      </Show>
    </>
  );
}

function FromProps(props: { readonly given: PersonaProps; readonly holders: Holders }) {
  const given = props.given;
  const avatar = createMemo(() => given.avatar, { lazy: true });
  const lines = [
    { level: 1, content: () => personaName(given.name) },
    { level: 2, content: children(() => given.secondaryText) },
    { level: 3, content: children(() => given.tertiaryText) },
    { level: 4, content: children(() => given.quaternaryText) },
  ] as const;
  const avatarProps = () => {
    const own = avatar();
    return isAvatarProps(own) ? own : undefined;
  };
  const element = () => {
    const own = avatar();
    return isAvatarProps(own) ? undefined : own;
  };
  return (
    <Layout
      holders={props.holders}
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

export function PersonaContent(props: Holders & { readonly given: PersonaProps }) {
  const given = props.given;
  const content = children(() => given.children);
  const isComposed = () => {
    const drawn = content();
    return Array.isArray(drawn) ? drawn.length > 0 : rendersSomething(drawn);
  };
  const sorted = createMemo(() => sortedForPersona(content.toArray()));
  const outside = () => [...sorted().replaced, ...(given.presenceOnly ? sorted().avatar : [])];
  return (
    <Show when={isComposed()} fallback={<FromProps given={given} holders={props} />}>
      <Layout
        holders={props}
        body={sorted().body}
        avatar={given.presenceOnly ? undefined : sorted().avatar}
        presence={sorted().presence}
      />
      <Show when={outside().length > 0}>
        <KeptUntilHydrated>{outside()}</KeptUntilHydrated>
      </Show>
    </Show>
  );
}
