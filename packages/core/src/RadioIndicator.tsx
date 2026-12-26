import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps, OsechiColor } from "#/src/colors.ts";
import {
  inlineControlLengths,
  inlineControlMotion,
  inlineControlSizes,
} from "#/src/inline-control.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { useRadioCard } from "#/src/radio-context.ts";
import { RadioDot } from "#/src/radio-dot.tsx";
import { radioIcon } from "#/src/radio-shape.stylex.ts";
import {
  type RadioIconComponent,
  type RadioSize,
  type RadioVariant,
  radioVariants,
} from "#/src/radio-types.ts";
import { radioIndicatorVariables } from "#/src/RadioIndicator.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const checked = {
  any: "[data-checked]",
  light: '[data-checked][data-variant="light"]',
  outline: '[data-checked][data-variant="outline"]',
} as const;

const styles = stylex.create({
  root: {
    "--radio-indicator-icon-color": variantColors.color,
    "--radio-indicator-icon-size": `calc(var(--radio-indicator-size) * ${radioIcon.share})`,
    "--radio-indicator-radius": "var(--radio-indicator-size)",
    "--radio-indicator-size": {
      default: inlineControlSizes.sm,
      '[data-size="xs"]': inlineControlSizes.xs,
      '[data-size="md"]': inlineControlSizes.md,
      '[data-size="lg"]': inlineControlSizes.lg,
      '[data-size="xl"]': inlineControlSizes.xl,
    },
    "--radio-indicator-icon-opacity": { default: 0, [checked.any]: 1 },
    "--radio-indicator-icon-transform": { default: radioIcon.hidden, [checked.any]: "none" },
    backgroundColor: {
      default: tokens["--osechi-color-body"],
      [checked.any]: variantColors.background,
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      [checked.any]: variantColors.background,
      [checked.light]: "transparent",
      [checked.outline]: variantColors.border,
    },
    borderRadius: "var(--radio-indicator-radius)",
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    flexShrink: 0,
    height: "var(--radio-indicator-size)",
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    position: "relative",
    transitionDuration: inlineControlMotion.duration,
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--radio-indicator-size)",
  },
  icon: {
    alignItems: "center",
    color: "var(--radio-indicator-icon-color)",
    display: "flex",
    inset: `calc((var(--radio-indicator-size) - var(--radio-indicator-icon-size)) / 2 - ${inlineControlLengths.border})`,
    justifyContent: "center",
    opacity: "var(--radio-indicator-icon-opacity)",
    pointerEvents: "none",
    position: "absolute",
    transform: "var(--radio-indicator-icon-transform)",
    transitionDuration: inlineControlMotion.iconDuration,
    transitionProperty: {
      default: "opacity, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});

export type RadioIndicatorProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<RadioVariant> & {
    /** The side of the circle, from `xs` to `xl`, a number of pixels or any CSS length; `sm` unless given. */
    size?: VariableProp<typeof radioIndicatorVariables, "radio-indicator-size", RadioSize>;
    /** A full circle unless given, whatever the theme's `defaultRadius` is. */
    radius?: VariableProp<typeof radioIndicatorVariables, "radio-indicator-radius">;
    /** The colour of the icon, over the one of the variant and of `autoContrast`. */
    iconColor?: VariableProp<
      typeof radioIndicatorVariables,
      "radio-indicator-icon-color",
      OsechiColor
    >;
    /** The component that draws the icon, in place of the dot. */
    icon?: RadioIconComponent;
    /** Whether it shows as chosen. In a `Radio.Card`, as the card unless given. */
    checked?: boolean;
    disabled?: boolean;
    children?: never;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<RadioIndicatorProps>(radioIndicatorVariables)({
  variant: unlistedVariant,
});

/** The circle of a `Radio` with no input: it only shows a state, and assistive technology hears nothing of it. */
export function RadioIndicator(rawProps: RadioIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const card = useRadioCard();
  const isChecked = () => props.checked ?? card?.checked() ?? false;
  const { root, part } = createParts(radioIndicatorVariables, styles, props, {
    keep: ["checked", "children", "disabled", "icon", "size"],
    variables: {
      "radio-indicator-icon-color": "iconColor",
      "radio-indicator-radius": "radius",
      "radio-indicator-size": () => (isNamedSize(props.size) ? undefined : props.size),
    },
    mod: () => [sizeMod(props.size), { checked: isChecked(), disabled: props.disabled }],
    color: { variants: radioVariants, default: unlistedVariant } satisfies ColorOption,
  });
  return (
    <div {...root}>
      <span {...part("icon")}>
        <RadioDot icon={props.icon} />
      </span>
    </div>
  );
}

RadioIndicator.classes = {
  root: stableClass("RadioIndicator", "root"),
  icon: stableClass("RadioIndicator", "icon"),
};
RadioIndicator.extend = extend<RadioIndicatorProps>;
RadioIndicator.withProps = withProps(RadioIndicator);
