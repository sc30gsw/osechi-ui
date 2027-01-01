import * as stylex from "@stylexjs/stylex";
import { buttonGroupSectionLook } from "#/src/button-look.ts";
import { buttonGroupSectionVariables } from "#/src/ButtonGroupSection.variables.ts";
import { type ButtonSize, buttonSizeLengths } from "#/src/button-size.ts";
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
      "[data-has-variant]": variantBorder.whole,
    },
    "border-block": `var(--section-bd, ${variantBorder.whole})`,
    "border-inline": `var(--section-bd, ${variantBorder.whole})`,
  },
});

const styles = withSharedLook(buttonGroupSectionLook, own);

export type ButtonGroupSectionProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfButton)[number]> & {
    size?: VariableProp<typeof buttonGroupSectionVariables, "section-height", ButtonSize>;
    radius?: VariableProp<typeof buttonGroupSectionVariables, "section-radius">;
  }
>;

const unlistedVariant = "default";
const defaults = defaultsOf<ButtonGroupSectionProps>(buttonGroupSectionVariables)({
  variant: unlistedVariant,
});

const rootVariables = rootVariablesOf(buttonGroupSectionVariables, defaults, {
  variables: {
    "section-fz": (props) => buttonSizeLengths(props.size).fontSize,
    "section-height": (props) => buttonSizeLengths(props.size).height,
    "section-padding-x": (props) => buttonSizeLengths(props.size).paddingX,
    "section-radius": "radius",
  },
  color: {
    variants: variantsOfButton,
    default: unlistedVariant,
    paints: {
      "--section-bg": "background",
      "--section-color": "color",
      "--section-bd": "line as wide as --button-border-width",
    },
    paintsWhenGiven: true,
  } satisfies ColorOption,
});

export function ButtonGroupSection(rawProps: ButtonGroupSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const isPainted = hasVariant(buttonGroupSectionVariables, rawProps);
  const { root } = createParts(buttonGroupSectionVariables, styles, props, {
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

ButtonGroupSection.classes = { root: stableClass("ButtonGroupSection", "root") };
ButtonGroupSection.varsResolver = varsResolverOf(
  buttonGroupSectionVariables,
  defaults,
  rootVariables,
);
ButtonGroupSection.extend = extend<ButtonGroupSectionProps>;
ButtonGroupSection.withProps = withProps(ButtonGroupSection);
