import * as stylex from "@stylexjs/stylex";
import { buttonGroupSectionLook } from "#/src/button-look.ts";
import { iconButtonGroupSectionVariables } from "#/src/IconButtonGroupSection.variables.ts";
import { type IconButtonSize, iconButtonSizeLengths } from "#/src/button-size.ts";
import { variantsOfButton } from "#/src/button-variants.ts";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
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
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";

const own = stylex.create({
  root: {
    "--section-bd": {
      default: null,
      "[data-has-variant]": variantBorder.inIconGroup,
    },
    "border-block": `var(--section-bd, ${variantBorder.inIconGroup})`,
    "border-inline": `var(--section-bd, ${variantBorder.inIconGroup})`,
  },
});

const styles = withSharedLook(buttonGroupSectionLook, own);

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
