import * as stylex from "@stylexjs/stylex";
import { isServer, type JSX } from "@solidjs/web";
import { children, createSignal, isHydrating, onSettled, Show } from "solid-js";
import { AvatarGroupContext } from "#/src/avatar-group-context.ts";
import { Avatar } from "#/src/Avatar.tsx";
import { avatarGroupVariables } from "#/src/AvatarGroup.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--ag-offset": "calc(var(--ag-spacing) * -1)",
    "--ag-spacing": tokens["--osechi-spacing-xs"],
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    paddingInlineStart: "var(--ag-spacing)",
  },
});

export type AvatarGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** How far each Avatar lies over the one before it: a key of the `spacing` scale, `xs` when unset, a number of pixels or any CSS length. */
    spacing?: VariableProp<typeof avatarGroupVariables, "ag-spacing">;
    /** The most children to show. A counter takes the place of the others. Every child shows unless given. */
    max?: number;
    /** How many people the group stands for, when it holds fewer children than that. The counter counts from it. The number of children unless given. */
    total?: number;
    /** Draws the counter from the number of people not shown. An `Avatar` with that number and a plus sign, such as `+5`, unless given. */
    renderOverflow?: (count: number) => JSX.Element;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AvatarGroupProps>(avatarGroupVariables)({});

function ShownAvatars(props: AvatarGroupProps) {
  const resolved = children(() => props.children);
  const avatars = () => resolved.toArray().filter(rendersSomething);
  const shown = () => avatars().slice(0, props.max);
  const beyond = () => avatars().slice(shown().length);
  const hidden = () => (props.total ?? avatars().length) - shown().length;
  const [awaitsHydration, setAwaitsHydration] = createSignal(isServer || isHydrating());
  onSettled(() => {
    setAwaitsHydration(false);
  });
  return (
    <>
      {shown()}
      <Show when={hidden() > 0}>
        <Show
          when={props.renderOverflow}
          fallback={<Avatar unstyled={props.unstyled}>{`+${hidden()}`}</Avatar>}
        >
          {props.renderOverflow?.(hidden())}
        </Show>
      </Show>
      <Show when={awaitsHydration() && beyond().length > 0}>
        <span hidden>{beyond()}</span>
      </Show>
    </>
  );
}

export function AvatarGroup(rawProps: AvatarGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(avatarGroupVariables, styles, props, {
    keep: ["children", "max", "total", "renderOverflow"],
    variables: { "ag-spacing": "spacing" },
  });
  return (
    <div {...root}>
      <AvatarGroupContext value={true}>
        <ShownAvatars {...props} />
      </AvatarGroupContext>
    </div>
  );
}

AvatarGroup.classes = { root: stableClass("AvatarGroup", "root") };
AvatarGroup.extend = extend<AvatarGroupProps>;
AvatarGroup.withProps = withProps(AvatarGroup);
