import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  isNamedSize,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { pickerControlVariables } from "#/src/PickerControl.variables.ts";
import { rangeColors } from "#/src/internal-range.stylex.ts";
import { rangeMarks } from "#/src/internal-range-marks.ts";

const cap = `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`;

const startSquare = ":is([data-in-range], [data-last-in-range]):not([data-first-in-range])";
const endSquare = ":is([data-in-range], [data-first-in-range]):not([data-last-in-range])";

const styles = stylex.create({
  root: {
    "--dpc-fz": {
      default: "calc(var(--dpc-size) * 7 / 18)",
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="sm"]': tokens["--osechi-font-size-sm"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    "--dpc-size": {
      default: "2.25rem",
      '[data-size="xs"]': "1.875rem",
      '[data-size="sm"]': "2.25rem",
      '[data-size="md"]': "2.625rem",
      '[data-size="lg"]': "3rem",
      '[data-size="xl"]': "3.375rem",
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      "[data-in-range]:not([data-selected])": rangeColors.between,
      "[data-selected]": { default: primaryColors["6"], ":hover": primaryColors["7"] },
      ":hover:not([data-selected]):not([data-in-range]):not(:disabled, [data-disabled])":
        tokens["--osechi-color-default"],
    },
    borderEndEndRadius: { default: cap, [endSquare]: 0 },
    borderEndStartRadius: { default: cap, [startSquare]: 0 },
    borderStartEndRadius: { default: cap, [endSquare]: 0 },
    borderStartStartRadius: { default: cap, [startSquare]: 0 },
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      "[data-selected]": primaryColors.contrast,
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--dpc-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "var(--dpc-size)",
    justifyContent: "center",
    lineHeight: 1,
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    textDecorationLine: {
      default: "none",
      ":disabled": "line-through",
      "[data-disabled]": "line-through",
    },
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "color, opacity, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    width: {
      default: "var(--dpc-width, calc(var(--dpc-size) * 7 / 3 + 0.09375rem))",
      "[data-full-width]": "100%",
    },
  },
});

export type PickerControlProps = ElementProps<
  "button",
  typeof styles,
  {
    disabled?: boolean;
    /** Not taken by a disabled control, which cannot be selected or be in a range. */
    selected?: boolean;
    /** Marks a control of a selected range. Its corners are square, except the start corners of `firstInRange` and the end corners of `lastInRange`. A selected control is not marked. */
    inRange?: boolean;
    firstInRange?: boolean;
    lastInRange?: boolean;
    /** Height: `xs` to `xl`, a number of pixels or any CSS length. The width and the text grow with it. */
    size?: VariableProp<
      typeof pickerControlVariables,
      "dpc-size",
      "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
    >;
    /** Fills the width of the parent. */
    fullWidth?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<PickerControlProps>(pickerControlVariables)({ size: "sm" });

const rootVariables = rootVariablesOf(pickerControlVariables, defaults, {
  variables: { "dpc-size": (props) => (isNamedSize(props.size) ? undefined : props.size) },
});

export function PickerControl(rawProps: PickerControlProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(pickerControlVariables, styles, props, {
    keep: [
      "disabled",
      "selected",
      "inRange",
      "firstInRange",
      "lastInRange",
      "size",
      "fullWidth",
      "children",
    ],
    ...rootVariables,
    mod: () => {
      const marks = rangeMarks(props);
      return [
        sizeMod(props.size),
        {
          pickerControl: true,
          disabled: props.disabled,
          fullWidth: props.fullWidth,
          ...marks,
          inRange: marks.inRange && !marks.selected,
        },
      ];
    },
    fallback: {
      type: () => "button",
      "aria-pressed": () => (rangeMarks(props).selected ? "true" : "false"),
    },
  });
  return (
    <button {...root} disabled={props.disabled}>
      {props.children}
    </button>
  );
}

PickerControl.classes = { root: stableClass("PickerControl", "root") };
PickerControl.varsResolver = varsResolverOf(pickerControlVariables, defaults, rootVariables);
PickerControl.extend = extend<PickerControlProps>;
PickerControl.withProps = withProps(PickerControl);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    PickerControl: PickerControlProps;
  }
}
