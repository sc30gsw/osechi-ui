import * as stylex from "@stylexjs/stylex";
import { iconButtonGroupSectionVariables } from "#/src/IconButtonGroupSection.variables.ts";
import { type IconButtonSize, iconButtonSizeLengths } from "#/src/button-size.ts";
import { variantsOfButton } from "#/src/button-variants.ts";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { hasVariant } from "#/src/has-variant.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { raised } from "#/src/raised.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--section-bd": {
      default: null,
      "[data-has-variant]": variantBorder.inIconGroup,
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
    "border-block": `var(--section-bd, ${variantBorder.inIconGroup})`,
    "border-inline": `var(--section-bd, ${variantBorder.inIconGroup})`,
    borderRadius: `var(--section-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    "--joined-shadow": {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxShadow: {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxSizing: "border-box",
    color: "var(--section-color, var(--osechic-variant-color))",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--section-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "var(--section-height)",
    justifyContent: "center",
    paddingInline: "var(--section-padding-x)",
    verticalAlign: "middle",
  },
});

export type IconButtonGroupSectionProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfButton)[number]> & {
    size?: VariableProp<typeof iconButtonGroupSectionVariables, "section-height", IconButtonSize>;
    radius?: VariableProp<typeof iconButtonGroupSectionVariables, "section-radius">;
  }
>;

const unlistedVariant = "default";
const defaults = defaultsOf<IconButtonGroupSectionProps>(iconButtonGroupSectionVariables)({
  variant: unlistedVariant,
});

export function IconButtonGroupSection(rawProps: IconButtonGroupSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const isPainted = hasVariant(iconButtonGroupSectionVariables, rawProps);
  const { root } = createParts(iconButtonGroupSectionVariables, styles, props, {
    keep: ["size"],
    variables: {
      "section-fz": () => iconButtonSizeLengths(props.size).fontSize,
      "section-height": () => iconButtonSizeLengths(props.size).height,
      "section-padding-x": () => iconButtonSizeLengths(props.size).paddingX,
      "section-radius": "radius",
    },
    mod: () => [
      sizeMod(props.size),
      {
        "has-variant": isPainted(),
        joins: true,
      },
    ],
    color: {
      variants: variantsOfButton,
      default: unlistedVariant,
    } satisfies ColorOption,
  });
  return <div {...root} />;
}

IconButtonGroupSection.classes = { root: stableClass("IconButtonGroupSection", "root") };
IconButtonGroupSection.extend = extend<IconButtonGroupSectionProps>;
IconButtonGroupSection.withProps = withProps(IconButtonGroupSection);
