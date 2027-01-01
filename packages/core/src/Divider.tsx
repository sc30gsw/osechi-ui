import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { dividerVariables } from "#/src/Divider.variables.ts";
import { createBehaviour, separator } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const horizontalLine = '[data-orientation="horizontal"]:not([data-with-label])';
const vertical = '[data-orientation="vertical"]';

const styles = stylex.create({
  root: {
    "--divider-border-style": "solid",
    "--divider-color": tokens["--osechi-color-separator"],
    "--divider-size": tokens["--osechi-divider-size-xs"],
    alignSelf: { default: null, [vertical]: "stretch" },
    borderInlineStartColor: "var(--divider-color)",
    borderInlineStartStyle: { default: null, [vertical]: "var(--divider-border-style)" },
    borderInlineStartWidth: { default: null, [vertical]: "var(--divider-size)" },
    borderTopColor: "var(--divider-color)",
    borderTopStyle: { default: null, [horizontalLine]: "var(--divider-border-style)" },
    borderTopWidth: { default: null, [horizontalLine]: "var(--divider-size)" },
    boxSizing: "border-box",
  },
  label: {
    alignItems: "center",
    color: tokens["--osechi-color-muted"],
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    whiteSpace: "nowrap",
    "::before": {
      borderTopColor: "var(--divider-color)",
      borderTopStyle: "var(--divider-border-style)",
      borderTopWidth: "var(--divider-size)",
      content: '""',
      display: { default: null, '[data-position="left"]': "none" },
      flexGrow: 1,
      marginInlineEnd: tokens["--osechi-spacing-xs"],
    },
    "::after": {
      borderTopColor: "var(--divider-color)",
      borderTopStyle: "var(--divider-border-style)",
      borderTopWidth: "var(--divider-size)",
      content: '""',
      display: { default: null, '[data-position="right"]': "none" },
      flexGrow: 1,
      marginInlineStart: tokens["--osechi-spacing-xs"],
    },
  },
});

export type DividerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The colour of the line: a palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** The thickness of the line: a key of the `divider-size` scale (`xs` unless given), a number of pixels or any CSS length. */
    size?: VariableProp<typeof dividerVariables, "divider-size">;
    /** How the line is drawn, solid unless given. */
    variant?: "solid" | "dashed" | "dotted";
    /** Text or an element on the line, which names the separator for assistive technology unless `aria-label` or `aria-labelledby` is given. A vertical divider shows none and takes no name from it. Safari hides what is inside a separator from assistive technology, so for a link or a button on the line give the root `role="presentation"`. */
    label?: JSX.Element;
    /** Where the label sits on the line, in the middle unless given. In a right-to-left page `left` is the right end. */
    labelPosition?: "left" | "center" | "right";
    /** Which way the line runs. A vertical one is as high as the row it is in. */
    orientation?: "horizontal" | "vertical";
    /** Takes none: give the text on the line as `label`. */
    children?: never;
  }
>;

const defaults = defaultsOf<DividerProps>(dividerVariables)({ orientation: "horizontal" });

const rootVariables = rootVariablesOf(dividerVariables, defaults, {
  variables: {
    "divider-border-style": "variant",
    "divider-color": "color",
    "divider-size": "size",
  },
});

export function Divider(rawProps: DividerProps) {
  const props = withDefaults(defaults, rawProps);
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const withLabel = () => props.orientation !== "vertical" && rendersSomething(label());
  const given = (name: string) =>
    givenUnder(props, name) ?? givenUnder(props.attributes?.root, name);
  const isSeparator = () => (given("role") ?? "separator") === "separator";
  const labelId = () => textId(givenUnder(props.attributes?.label, "id")) ?? `${generatedId}-label`;
  const isNamedByItsLabel = () => withLabel() && isSeparator() && given("aria-label") === undefined;
  const behaviour = createBehaviour(
    separator,
    () => ({ orientation: props.orientation }),
    isSeparator,
  );
  const { root, part } = behaviour.bind(
    createParts(dividerVariables, styles, props, {
      keep: ["children", "label", "labelPosition", "orientation"],
      ...rootVariables,
      mod: () => [
        { orientation: props.orientation, withLabel: withLabel(), variant: props.variant },
        sizeMod(props.size),
      ],
      attributesOf: { label: () => ({ "data-position": props.labelPosition }) },
      fallback: { "aria-labelledby": () => (isNamedByItsLabel() ? labelId() : undefined) },
    }),
    { root: { slot: "root" } },
  );
  return (
    <div {...root}>
      <Show when={withLabel()}>
        <span {...part("label")} id={labelId()}>
          {label()}
        </span>
      </Show>
    </div>
  );
}

Divider.classes = {
  root: stableClass("Divider", "root"),
  label: stableClass("Divider", "label"),
};
Divider.varsResolver = varsResolverOf(dividerVariables, defaults, rootVariables);
Divider.extend = extend<DividerProps>;
Divider.withProps = withProps(Divider);
