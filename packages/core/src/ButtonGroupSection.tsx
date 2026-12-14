import * as stylex from "@stylexjs/stylex";
import { buttonGroupSectionVariables } from "#/src/ButtonGroupSection.variables.ts";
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
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--section-fz": tokens["--osechi-font-size-sm"],
    "--section-height": tokens["--osechi-control-height-sm"],
    "--section-padding-x": tokens["--osechi-control-padding-sm"],
    alignItems: "center",
    backgroundColor: "var(--section-bg, var(--osechic-variant-background))",
    backgroundImage: variantColors.image,
    borderColor: "var(--section-bd, var(--osechic-variant-border))",
    borderRadius: `var(--section-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    borderStyle: "solid",
    borderWidth: "var(--button-border-width, 0.0625rem)",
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
    size?: VariableProp<
      typeof buttonGroupSectionVariables,
      "section-height",
      ScaleValue<"control-height">
    >;
    radius?: VariableProp<typeof buttonGroupSectionVariables, "section-radius">;
  }
>;

const unlistedVariant = "default";
const defaults = defaultsOf<ButtonGroupSectionProps>(buttonGroupSectionVariables)({
  variant: unlistedVariant,
  autoContrast: true,
});

export function ButtonGroupSection(rawProps: ButtonGroupSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(buttonGroupSectionVariables, styles, props, {
    variables: {
      "section-fz": "size",
      "section-height": "size",
      "section-padding-x": "size",
      "section-radius": "radius",
    },
    mod: () => [sizeMod(props.size)],
    color: {
      variants: variantsOfButtonGroupSection,
      default: unlistedVariant,
    } satisfies ColorOption,
  });
  return <div {...root} />;
}

ButtonGroupSection.extend = extend<ButtonGroupSectionProps>;
ButtonGroupSection.withProps = withProps(ButtonGroupSection);
