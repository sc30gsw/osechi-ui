import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { fieldGround, fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { FieldsetLegend } from "#/src/fieldset-legend.tsx";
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
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const padding = "1.5rem";
const onTheCard = '[data-variant="default"]';
const filled = '[data-variant="filled"]';
const unstyled = '[data-variant="unstyled"]';
const legendOnTheBorder = '[data-legend-placement="border"]';

const styles = stylex.create({
  root: {
    "--fieldset-legend-space": {
      default: padding,
      [legendOnTheBorder]: 0,
      [unstyled]: tokens["--osechi-spacing-sm"],
    },
    "--fieldset-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`,
    "--osechi-input-fill": {
      default: null,
      [onTheCard]: fieldOnASurface.fill,
    },
    "--osechi-input-edge": {
      default: null,
      [onTheCard]: fieldOnASurface.edge,
    },
    "--osechi-input-grey-ground": {
      default: null,
      [onTheCard]: fieldOnASurface.grey,
      [filled]: fieldOnASurface.onGrey,
    },
    "--osechi-field-fill": {
      default: null,
      [onTheCard]: "100%",
      [filled]: "initial",
    },
    "--osechi-field-shadow": {
      default: null,
      [onTheCard]: fieldGround.shadowOnGrey,
      [filled]: "initial",
    },
    backgroundColor: {
      default: "transparent",
      [onTheCard]: tokens["--osechi-color-surface"],
      [filled]: tokens["--osechi-color-fill"],
    },
    borderColor: {
      default: null,
      [onTheCard]: {
        default: "transparent",
        [legendOnTheBorder]: tokens["--osechi-color-border"],
      },
      [filled]: {
        default: "transparent",
        [legendOnTheBorder]: tokens["--osechi-color-border"],
      },
    },
    borderRadius: {
      default: "var(--fieldset-radius)",
      [unstyled]: 0,
    },
    borderStyle: {
      default: null,
      [onTheCard]: "solid",
      [filled]: "solid",
      [unstyled]: "none",
    },
    borderWidth: {
      default: null,
      [onTheCard]: "0.0625rem",
      [filled]: "0.0625rem",
      [unstyled]: 0,
    },
    boxShadow: {
      default: "none",
      [onTheCard]: tokens["--osechi-shadow-xs"],
    },
    boxSizing: "border-box",
    flexWrap: {
      default: null,
      [`:not(${legendOnTheBorder}):has(> legend)`]: "wrap",
    },
    minInlineSize: "auto",
    padding: {
      default: padding,
      [unstyled]: 0,
    },
  },
  legend: {
    color: tokens["--osechi-color-text"],
    display: "block",
    flexShrink: 0,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    gridColumn: "1 / -1",
    lineHeight: tokens["--osechi-line-height-md"],
    marginBlockEnd: "var(--fieldset-legend-space)",
    width: "100%",
  },
});

type FieldsetVariant = "default" | "filled" | "unstyled";
type FieldsetLegendPlacement = "inside" | "border";

export type FieldsetProps = ElementProps<
  "fieldset",
  typeof styles,
  {
    /** Names the group. It renders in a native `legend` before the children, and is left out when it renders nothing. `inside` the card it takes a full line in a flex or grid layout of the root, and a flex root wraps while it has one. Put the children in a `Group`, a `Stack` or a `SimpleGrid` to lay them out without it. A control in it stays enabled while the fieldset is `disabled`. */
    legend?: JSX.Element;
    /** `inside` puts the legend over the children, within the padding. `border` puts it on the top line of the card, shows that line on every side, and takes the legend out of a flex or grid layout of the root. The `unstyled` variant has no line, so its legend is always `inside`. */
    legendPlacement?: FieldsetLegendPlacement;
    /** Sets `--fieldset-radius` on the root; a number is pixels. Unless given, the theme's `defaultRadius`, and the `3xl` radius when the theme has none, inside another Fieldset too. The `unstyled` variant has square corners. */
    radius?: VariableProp<typeof fieldsetVariables, "fieldset-radius">;
    /** `default` is a card on the surface colour, in which each `Input` of the variant `default` takes a light grey fill, and in the dark scheme a raised fill with a thin line. `filled` is a grey area with no shadow. `unstyled` has no padding or background. */
    variant?: FieldsetVariant;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<FieldsetProps>(fieldsetVariables)({
  legendPlacement: "inside",
  variant: "default",
});

const rootVariables = rootVariablesOf(fieldsetVariables, defaults, {
  variables: { "fieldset-radius": "radius" },
});

export function Fieldset(rawProps: FieldsetProps) {
  const props = withDefaults(defaults, rawProps);
  const legend = children(() => props.legend);
  const placement = () => (props.variant === "unstyled" ? "inside" : props.legendPlacement);
  const { root, part } = createParts(fieldsetVariables, styles, props, {
    keep: ["children", "legend", "legendPlacement", "variant"],
    ...rootVariables,
    mod: () => ({ "legend-placement": placement(), variant: props.variant }),
  });
  return (
    <fieldset {...root}>
      <Show when={rendersSomething(legend())}>
        <FieldsetLegend placement={placement()} unstyled={props.unstyled}>
          <span {...part("legend")}>{legend()}</span>
        </FieldsetLegend>
      </Show>
      {props.children}
    </fieldset>
  );
}

Fieldset.classes = {
  root: stableClass("Fieldset", "root"),
  legend: stableClass("Fieldset", "legend"),
};
Fieldset.varsResolver = varsResolverOf(fieldsetVariables, defaults, rootVariables);
Fieldset.extend = extend<FieldsetProps>;
Fieldset.withProps = withProps(Fieldset);
