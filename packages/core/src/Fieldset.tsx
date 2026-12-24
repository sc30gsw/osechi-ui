import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { fieldsetVariables } from "#/src/Fieldset.variables.ts";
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
    "--fieldset-legend-space": {
      default: "0px",
      '[data-variant="unstyled"]': tokens["--osechi-spacing-sm"],
    },
    "--fieldset-legend-inset": {
      default: "0.125rem",
      '[data-variant="unstyled"]': "0px",
    },
    backgroundColor: {
      default: "transparent",
      '[data-variant="default"]': tokens["--osechi-color-body"],
      '[data-variant="filled"]': tokens["--osechi-color-surface"],
    },
    borderColor: {
      default: null,
      '[data-variant="default"]': tokens["--osechi-color-border"],
      '[data-variant="filled"]': tokens["--osechi-color-border"],
    },
    borderRadius: {
      default: `var(--fieldset-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]}))`,
      '[data-variant="unstyled"]': 0,
    },
    borderStyle: {
      default: null,
      '[data-variant="default"]': "solid",
      '[data-variant="filled"]': "solid",
      '[data-variant="unstyled"]': "none",
    },
    borderWidth: {
      default: null,
      '[data-variant="default"]': "1px",
      '[data-variant="filled"]': "1px",
      '[data-variant="unstyled"]': 0,
    },
    boxSizing: "border-box",
    minInlineSize: "auto",
    paddingBlockEnd: {
      default: tokens["--osechi-spacing-lg"],
      '[data-variant="unstyled"]': 0,
    },
    paddingBlockStart: {
      default: tokens["--osechi-spacing-xs"],
      '[data-variant="unstyled"]': 0,
    },
    paddingInline: {
      default: tokens["--osechi-spacing-lg"],
      '[data-variant="unstyled"]': 0,
    },
  },
  legend: {
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    fontWeight: 500,
    lineHeight: tokens["--osechi-line-height-md"],
    marginBlockEnd: "var(--fieldset-legend-space)",
    paddingInline: "var(--fieldset-legend-inset)",
  },
});

type FieldsetVariant = "default" | "filled" | "unstyled";

export type FieldsetProps = ElementProps<
  "fieldset",
  typeof styles,
  {
    /** Names the group. It renders in a native `legend` before the children, and is left out when it renders nothing. A control in it stays enabled while the fieldset is `disabled`. */
    legend?: JSX.Element;
    /** `--fieldset-radius` on the root: a step of the radius scale, a number of pixels or a CSS length. The theme's `defaultRadius` unless given. The `unstyled` variant has square corners. */
    radius?: VariableProp<typeof fieldsetVariables, "fieldset-radius">;
    /** `default` and `filled` draw a line around the group, `unstyled` draws the legend alone. */
    variant?: FieldsetVariant;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<FieldsetProps>(fieldsetVariables)({ variant: "default" });

export function Fieldset(rawProps: FieldsetProps) {
  const props = withDefaults(defaults, rawProps);
  const legend = children(() => props.legend);
  const { root, part } = createParts(fieldsetVariables, styles, props, {
    keep: ["children", "legend", "variant"],
    variables: { "fieldset-radius": "radius" },
    mod: () => ({ variant: props.variant }),
  });
  return (
    <fieldset {...root}>
      <Show when={rendersSomething(legend())}>
        <legend {...part("legend")}>{legend()}</legend>
      </Show>
      {props.children}
    </fieldset>
  );
}

Fieldset.classes = {
  root: stableClass("Fieldset", "root"),
  legend: stableClass("Fieldset", "legend"),
};
Fieldset.extend = extend<FieldsetProps>;
Fieldset.withProps = withProps(Fieldset);
