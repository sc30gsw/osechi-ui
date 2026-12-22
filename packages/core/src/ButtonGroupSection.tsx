import * as stylex from "@stylexjs/stylex";
import { buttonGroupSectionVariables } from "#/src/ButtonGroupSection.variables.ts";
import { type ButtonSize, buttonSizeLengths } from "#/src/button-size.ts";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--section-bd": {
      default: null,
      "[data-has-variant]": `var(--button-border-width, 0.0625rem) solid ${variantColors.border}`,
    },
    "--section-bg": {
      default: null,
      "[data-has-variant]": variantColors.background,
    },
    "--section-color": variantColors.color,
    "--section-fz": tokens["--osechi-font-size-sm"],
    "--section-height": tokens["--osechi-control-height-sm"],
    "--section-padding-x": tokens["--osechi-control-padding-sm"],
    alignItems: "center",
    backgroundColor: "var(--section-bg, var(--osechic-variant-background))",
    backgroundImage: variantColors.image,
    borderColor: variantColors.border,
    borderRadius: `var(--section-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    borderStyle: "solid",
    borderWidth: "var(--button-border-width, 0.0625rem)",
    boxSizing: "border-box",
    color: "var(--section-color, var(--osechic-variant-color))",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--section-fz)",
    fontWeight: 500,
    height: "var(--section-height)",
    justifyContent: "center",
    paddingInline: "var(--section-padding-x)",
    verticalAlign: "middle",
  },
});

const variantsOfButtonGroupSection = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
  "gradient",
] as const;

export type ButtonGroupSectionProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfButtonGroupSection)[number]> & {
    size?: VariableProp<typeof buttonGroupSectionVariables, "section-height", ButtonSize>;
    radius?: VariableProp<typeof buttonGroupSectionVariables, "section-radius">;
  }
>;

const unlistedVariant = "default";
const defaults = defaultsOf<ButtonGroupSectionProps>(buttonGroupSectionVariables)({
  variant: unlistedVariant,
});

export function ButtonGroupSection(rawProps: ButtonGroupSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(buttonGroupSectionVariables, styles, props, {
    keep: ["size"],
    variables: {
      "section-fz": () => buttonSizeLengths(props.size).fontSize,
      "section-height": () => buttonSizeLengths(props.size).height,
      "section-padding-x": () => buttonSizeLengths(props.size).paddingX,
      "section-radius": "radius",
    },
    mod: () => [
      sizeMod(props.size),
      {
        "has-variant":
          props.color !== undefined ||
          rawProps.variant !== undefined ||
          props.variant !== unlistedVariant,
      },
    ],
    color: {
      variants: variantsOfButtonGroupSection,
      default: unlistedVariant,
    } satisfies ColorOption,
  });
  return <div {...root} />;
}

ButtonGroupSection.classes = { root: stableClass("ButtonGroupSection", "root") };
ButtonGroupSection.extend = extend<ButtonGroupSectionProps>;
ButtonGroupSection.withProps = withProps(ButtonGroupSection);
