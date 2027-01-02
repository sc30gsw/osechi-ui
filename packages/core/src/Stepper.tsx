import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createStepper, type StepperController } from "#/src/create-stepper.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import {
  StepperContext,
  type StepperFragment,
  type StepperIconPosition,
  type StepperLabelPosition,
  type StepperOrientation,
  type StepperSize,
  type StepperStepPart,
} from "#/src/stepper-context.ts";
import { stepperLook } from "#/src/stepper-look.stylex.ts";
import { StepperStepsAndContent } from "#/src/stepper-steps.tsx";
import { stepperVariables } from "#/src/Stepper.variables.ts";
import { StepperCompleted } from "#/src/stepper-completed.tsx";
import { StepperStep } from "#/src/StepperStep.tsx";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const vertical = '[data-orientation="vertical"]';
const belowOrVertical = `:is([data-label-position="bottom"], ${vertical})`;
const forcedColors = "@media (forced-colors: active)";

const styles = stylex.create({
  root: {
    "--stepper-color": "var(--osechic-shade-filled)",
    "--stepper-content-padding": tokens["--osechi-spacing-md"],
    "--stepper-contrast-color": "var(--osechic-shade-contrast)",
    "--stepper-fz": {
      default: tokens["--osechi-font-size-md"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="sm"]': tokens["--osechi-font-size-sm"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    "--stepper-icon-size": {
      default: "2.25rem",
      '[data-size="xs"]': "1.75rem",
      '[data-size="sm"]': "2rem",
      '[data-size="lg"]': "2.625rem",
      '[data-size="xl"]': "3rem",
    },
    color: tokens["--osechi-color-text"],
  },
  steps: {
    alignItems: {
      default: "center",
      [belowOrVertical]: "flex-start",
      [`${vertical}[data-icon-position="right"]`]: "flex-end",
    },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexWrap: { default: "nowrap", "[data-wrap]": "wrap" },
    overflowWrap: { default: "anywhere", [`:not([data-wrap], ${vertical})`]: "break-word" },
    rowGap: { default: tokens["--osechi-spacing-md"], [vertical]: stepperLook.halfALine },
  },
  separator: {
    backgroundColor: { default: stepperLook.lineColor, [forcedColors]: "GrayText" },
    borderRadius: "9999px",
    display: "flex",
    flexBasis: 0,
    flexGrow: 1,
    height: stepperLook.line,
    marginInline: tokens["--osechi-spacing-sm"],
    marginTop: {
      default: null,
      '[data-label-position="bottom"]': `calc((var(--stepper-icon-size) - ${stepperLook.line}) / 2)`,
    },
    minWidth: "1rem",
    overflow: "hidden",
    transitionDuration: "220ms",
    transitionProperty: {
      default: "width",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    "::before": {
      backgroundColor: { default: "var(--stepper-color)", [forcedColors]: "Highlight" },
      content: '""',
      transition: "inherit",
      width: { default: "0%", "[data-active]": "100%" },
    },
  },
  content: {
    paddingTop: "var(--stepper-content-padding)",
  },
});

export type StepperProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `Stepper.Step`s and one `Stepper.Completed`, also from `For`, `Show`, a context or a component of yours, but not inside an element. Any other element takes the place of a step with no content. Put a `Loading` or an `Errored` around the `Stepper` or inside the content or the label of a step, and never around a step, which the `Stepper` then does not see. */
    children?: JSX.Element;
    /** What `createStepper` returns. It then holds the active step, and `active`, `defaultActive` and `onActiveChange` are ignored. */
    controller?: StepperController | null;
    /** The index of the active step. The app then holds it. Without `onActiveChange` or `onStepClick` the steps take no press. */
    active?: number;
    /** The first active step while the app does not hold it, `0` unless given. */
    defaultActive?: number;
    /** Called with the index of the step that the user asks for. */
    onActiveChange?: (active: number) => void;
    /** Called with the index of a step that takes a press, the active one included, after the step is asked for. */
    onStepClick?: (step: number) => void;
    /** Drawn in every step in place of its number: an element, or a component that is given `step`. */
    icon?: StepperFragment;
    /** Drawn in a completed step in place of the tick. */
    completedIcon?: StepperFragment;
    /** Drawn in the active step in place of `icon`. */
    progressIcon?: StepperFragment;
    /** The colour of the active and the completed steps, the primary palette unless given: a palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. `false` makes the icon of a completed step the theme's white. */
    autoContrast?: boolean;
    /** The width and the height of the icons, `size`'s unless given: a number of pixels or any CSS length. */
    iconSize?: VariableProp<typeof stepperVariables, "stepper-icon-size">;
    /** The room between the steps and the content. */
    contentPadding?: VariableProp<typeof stepperVariables, "stepper-content-padding">;
    orientation?: StepperOrientation;
    /** The side of the label the icon is on. Has no effect with `labelPosition="bottom"`. */
    iconPosition?: StepperIconPosition;
    /** `bottom` puts the label under the icon. Has no effect in a vertical stepper. */
    labelPosition?: StepperLabelPosition;
    /** The size of the icons and of the text, `md` unless given. */
    size?: StepperSize;
    /** The corners of the icons, a circle unless given. */
    radius?: VariableProp<typeof stepperVariables, "stepper-radius">;
    /** `false` lets the user go back to completed steps only. */
    allowNextStepsSelect?: boolean;
    /** Moves steps that do not fit to the next line. Has no effect in a vertical stepper. */
    wrap?: boolean;
    /** Creates the content of every step at once and keeps it, hidden by its `hidden` attribute while its step is not active. */
    keepMounted?: boolean;
  },
  StepperStepPart
>;

const defaults = defaultsOf<StepperProps>(stepperVariables)({
  allowNextStepsSelect: true,
  iconPosition: "left",
  keepMounted: false,
  labelPosition: "right",
  orientation: "horizontal",
  wrap: true,
});

const rootVariables = rootVariablesOf(stepperVariables, defaults, {
  color: {
    filled: { color: "--stepper-color", text: "--stepper-contrast-color" },
    orPrimary: true,
  },
  variables: {
    "stepper-content-padding": "contentPadding",
    "stepper-icon-size": "iconSize",
    "stepper-radius": "radius",
  },
});

export function Stepper(rawProps: StepperProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const own = createStepper({
    active: () => props.active,
    defaultActive: () => props.defaultActive,
    onActiveChange: (active) => props.onActiveChange?.(active),
  });
  const controller = () => props.controller ?? own;
  const horizontal = () => props.orientation !== "vertical";
  const labelPosition = () => (horizontal() ? props.labelPosition : undefined);
  const { root, part } = createParts(stepperVariables, styles, props, {
    ...rootVariables,
    keep: [
      "active",
      "allowNextStepsSelect",
      "autoContrast",
      "children",
      "color",
      "completedIcon",
      "controller",
      "defaultActive",
      "icon",
      "iconPosition",
      "keepMounted",
      "labelPosition",
      "onActiveChange",
      "onStepClick",
      "orientation",
      "progressIcon",
      "size",
      "wrap",
    ],
    mod: () => sizeMod(props.size),
    attributesOf: {
      steps: () => ({
        "data-icon-position": props.iconPosition,
        "data-label-position": labelPosition(),
        "data-orientation": props.orientation,
        "data-wrap": props.wrap && horizontal(),
      }),
    },
  });
  return (
    <div {...root}>
      <StepperContext
        value={{
          active: () => controller().active(),
          allowNextStepsSelect: () => props.allowNextStepsSelect,
          autoContrast: () => props.autoContrast,
          carried: carrierOf("Stepper", props, theme, { passesUnstyled: true }),
          color: () => props.color,
          completedIcon: () => props.completedIcon,
          icon: () => props.icon,
          iconPosition: () => props.iconPosition,
          labelPosition,
          orientation: () => props.orientation,
          progressIcon: () => props.progressIcon,
          select: (step) => {
            controller().setActive(step);
            props.onStepClick?.(step);
          },
          takesPresses: () =>
            Boolean(props.controller) ||
            props.active === undefined ||
            typeof props.onActiveChange === "function" ||
            typeof props.onStepClick === "function",
        }}
      >
        <StepperStepsAndContent
          controller={controller()}
          horizontal={horizontal()}
          labelPosition={labelPosition()}
          keepMounted={props.keepMounted}
          part={part}
        >
          {props.children}
        </StepperStepsAndContent>
      </StepperContext>
    </div>
  );
}

Stepper.Step = StepperStep;
Stepper.Completed = StepperCompleted;

Stepper.classes = {
  root: stableClass("Stepper", "root"),
  steps: stableClass("Stepper", "steps"),
  separator: stableClass("Stepper", "separator"),
  content: stableClass("Stepper", "content"),
  step: stableClass("Stepper", "step"),
  stepLoader: stableClass("Stepper", "stepLoader"),
  verticalSeparator: stableClass("Stepper", "verticalSeparator"),
  stepWrapper: stableClass("Stepper", "stepWrapper"),
  stepIcon: stableClass("Stepper", "stepIcon"),
  stepCompletedIcon: stableClass("Stepper", "stepCompletedIcon"),
  stepIconContent: stableClass("Stepper", "stepIconContent"),
  stepBody: stableClass("Stepper", "stepBody"),
  stepLabel: stableClass("Stepper", "stepLabel"),
  stepDescription: stableClass("Stepper", "stepDescription"),
};
Stepper.varsResolver = varsResolverOf(stepperVariables, defaults, rootVariables);
Stepper.extend = extend<StepperProps>;
Stepper.withProps = withProps(Stepper);
