import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { useCheckboxCard } from "#/src/checkbox-context.ts";
import { CheckboxIcon } from "#/src/checkbox-icon.tsx";
import { checkboxLengths, checkboxSizes } from "#/src/checkbox-shape.stylex.ts";
import { inlineControlLengths, inlineControlMotion } from "#/src/inline-control.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  type CheckboxIconComponent,
  type CheckboxSize,
  type CheckboxVariant,
  checkboxVariants,
} from "#/src/checkbox-types.ts";
import { checkboxIndicatorVariables } from "#/src/CheckboxIndicator.variables.ts";
import type { ColorOption, ColorProps, OsechiColor } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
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

const drawn = "[data-drawn]";

const grey = `color-mix(in oklab, ${tokens["--osechi-color-fill"]} var(--osechi-field-fill, 0%), transparent)`;

const styles = stylex.create({
  root: {
    "--checkbox-indicator-icon-color": variantColors.color,
    "--checkbox-indicator-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    "--checkbox-indicator-size": {
      default: checkboxSizes.sm,
      '[data-size="xs"]': checkboxSizes.xs,
      '[data-size="md"]': checkboxSizes.md,
      '[data-size="lg"]': checkboxSizes.lg,
      '[data-size="xl"]': checkboxSizes.xl,
    },
    "--checkbox-indicator-icon-undrawn": { default: "15.4", [checked.any]: "0" },
    "--checkbox-indicator-icon-opacity": { default: 0, [checked.any]: 1 },
    "--checkbox-indicator-icon-transform": { default: "scale(0.7)", [checked.any]: "none" },
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [checked.any]: variantColors.background,
    },
    backgroundImage: {
      default: `linear-gradient(${grey}, ${grey})`,
      [checked.any]: "none",
    },
    borderColor: {
      default: "transparent",
      [checked.any]: variantColors.background,
      [checked.light]: "transparent",
      [checked.outline]: variantColors.border,
    },
    borderRadius: "var(--checkbox-indicator-radius)",
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxShadow: `var(--osechi-field-shadow, ${tokens["--osechi-shadow-xs"]})`,
    boxSizing: "border-box",
    flexShrink: 0,
    height: "var(--checkbox-indicator-size)",
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    position: "relative",
    transitionDuration: {
      default: inlineControlMotion.duration,
      [checked.any]: "0s",
    },
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--checkbox-indicator-size)",
    "::before": {
      borderRadius: "inherit",
      boxShadow: {
        default: `inset 0 0 0 calc(var(--checkbox-indicator-size) / 2) ${tokens["--osechi-color-surface"]}`,
        [checked.any]: `inset 0 0 0 0 ${tokens["--osechi-color-surface"]}`,
      },
      content: '""',
      inset: `calc(-1 * ${inlineControlLengths.border})`,
      opacity: {
        default: 0,
        [checked.any]: 1,
      },
      position: "absolute",
      transitionDuration: {
        default: "0s",
        [checked.any]: inlineControlMotion.duration,
      },
      transitionProperty: {
        default: "box-shadow",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      transitionTimingFunction: tokens["--osechi-ease-out"],
    },
  },
  icon: {
    alignItems: "center",
    color: "var(--checkbox-indicator-icon-color)",
    display: "flex",
    inset: `calc(${checkboxLengths.iconInset} - ${inlineControlLengths.border})`,
    justifyContent: "center",
    opacity: "var(--checkbox-indicator-icon-opacity)",
    pointerEvents: "none",
    position: "absolute",
    strokeDasharray: {
      default: null,
      [drawn]: "14 28",
    },
    strokeDashoffset: {
      default: null,
      [drawn]: "var(--checkbox-indicator-icon-undrawn)",
    },
    transform: {
      default: "var(--checkbox-indicator-icon-transform)",
      [drawn]: "none",
    },
    transitionDuration: {
      default: inlineControlMotion.iconDuration,
      [drawn]: `${inlineControlMotion.iconDuration}, ${inlineControlMotion.lineDuration}`,
    },
    transitionProperty: {
      default: "opacity, transform",
      [drawn]: {
        default: "opacity, stroke-dashoffset",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});

export type CheckboxIndicatorProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<CheckboxVariant> & {
    /** The side of the box, from `xs` to `xl`, a number of pixels or any CSS length; `sm` unless given. */
    size?: VariableProp<typeof checkboxIndicatorVariables, "checkbox-indicator-size", CheckboxSize>;
    /** The theme's `defaultRadius` unless given, or the `md` radius when the theme has none. */
    radius?: VariableProp<typeof checkboxIndicatorVariables, "checkbox-indicator-radius">;
    /** The colour of the icon, over the one of the variant and of `autoContrast`. */
    iconColor?: VariableProp<
      typeof checkboxIndicatorVariables,
      "checkbox-indicator-icon-color",
      OsechiColor
    >;
    /** The component that draws the icon, in place of the tick and the dash. */
    icon?: CheckboxIconComponent;
    /** Whether it shows as ticked. In a `Checkbox.Card`, as the card unless this or `indeterminate` is given. */
    checked?: boolean;
    /** Whether it shows the dash. In a `Checkbox.Card`, as the card unless given. */
    indeterminate?: boolean;
    disabled?: boolean;
    children?: never;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<CheckboxIndicatorProps>(checkboxIndicatorVariables)({
  variant: unlistedVariant,
});

/** The box of a `Checkbox` with no input: it only shows a state, and assistive technology hears nothing of it. */
export function CheckboxIndicator(rawProps: CheckboxIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const card = useCheckboxCard();
  const indeterminate = () => props.indeterminate ?? card?.indeterminate();
  const isChecked = () =>
    isGiven(props.checked) || isGiven(props.indeterminate)
      ? props.checked === true || props.indeterminate === true
      : card?.checked() === true || card?.indeterminate() === true;
  const { root, part } = createParts(checkboxIndicatorVariables, styles, props, {
    keep: ["checked", "children", "disabled", "icon", "indeterminate", "size"],
    variables: {
      "checkbox-indicator-icon-color": "iconColor",
      "checkbox-indicator-radius": "radius",
      "checkbox-indicator-size": () => (isNamedSize(props.size) ? undefined : props.size),
    },
    mod: () => [sizeMod(props.size), { checked: isChecked(), disabled: props.disabled }],
    color: { variants: checkboxVariants, default: unlistedVariant } satisfies ColorOption,
  });
  return (
    <div {...root}>
      <span {...part("icon")} data-drawn={isGiven(props.icon) ? undefined : ""}>
        <CheckboxIcon icon={props.icon} indeterminate={indeterminate()} />
      </span>
    </div>
  );
}

CheckboxIndicator.classes = {
  root: stableClass("CheckboxIndicator", "root"),
  icon: stableClass("CheckboxIndicator", "icon"),
};
CheckboxIndicator.extend = extend<CheckboxIndicatorProps>;
CheckboxIndicator.withProps = withProps(CheckboxIndicator);
