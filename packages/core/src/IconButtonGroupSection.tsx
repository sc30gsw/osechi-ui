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
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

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

const rootVariables = rootVariablesOf(iconButtonGroupSectionVariables, defaults, {
  variables: {
    "section-fz": (props) => iconButtonSizeLengths(props.size).fontSize,
    "section-height": (props) => iconButtonSizeLengths(props.size).height,
    "section-padding-x": (props) => iconButtonSizeLengths(props.size).paddingX,
    "section-radius": "radius",
  },
  color: {
    variants: variantsOfButton,
    default: unlistedVariant,
    paints: {
      "--section-bg": "background",
      "--section-color": "color",
      "--section-bd": "line as wide as --ai-border-width",
    },
    paintsWhenGiven: true,
  } satisfies ColorOption,
});

export function IconButtonGroupSection(rawProps: IconButtonGroupSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const isPainted = hasVariant(iconButtonGroupSectionVariables, rawProps);
  const { root } = createParts(iconButtonGroupSectionVariables, styles, props, {
    keep: ["size"],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      {
        "has-variant": isPainted(),
        joins: true,
      },
    ],
  });
  return <div {...root} />;
}

IconButtonGroupSection.classes = { root: stableClass("IconButtonGroupSection", "root") };
IconButtonGroupSection.varsResolver = varsResolverOf(
  iconButtonGroupSectionVariables,
  defaults,
  rootVariables,
);
IconButtonGroupSection.extend = extend<IconButtonGroupSectionProps>;
IconButtonGroupSection.withProps = withProps(IconButtonGroupSection);
