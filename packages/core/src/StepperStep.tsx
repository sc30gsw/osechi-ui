import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { type Accessor, children, createMemo, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { CheckIcon } from "#/src/check-icon.tsx";
import type { OsechiColor } from "#/src/colors.ts";
import { Loader } from "#/src/Loader.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import {
  type StepperFragment,
  type StepperIconPosition,
  type StepperOrientation,
  stepperStepParts,
  useStepper,
} from "#/src/stepper-context.ts";
import { stepperLook } from "#/src/stepper-look.stylex.ts";
import { createPlaceOfAStep } from "#/src/stepper-places.ts";
import { isStepSelectable, stateOfStep, type StepperStepState } from "#/src/stepper-states.ts";
import { stepperStepVariables } from "#/src/StepperStep.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { TransitionWithoutThemeDefaults } from "#/src/transition.tsx";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";

const iconDuration = 220;

const pressable = "[data-allow-click]";
const pressableInactive = `${pressable}:not([data-progress], [data-completed])`;
const progress = "[data-progress]";
const completed = "[data-completed]";
const labelBelow = '[data-label-position="bottom"]';
const iconOnTheRight = '[data-icon-position="right"]:not([data-label-position="bottom"])';
const vertical = '[data-orientation="vertical"]';
const forcedColors = "@media (forced-colors: active)";
const canHover = "@media (hover: hover)";
const onATouchScreen = "@media (pointer: coarse)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const halfALine = `calc(${tokens["--osechi-spacing-xs"]} / 2)`;

const layer = {
  alignItems: "center",
  display: "flex",
  inset: 0,
  justifyContent: "center",
  position: "absolute",
} as const;

const styles = stylex.create({
  root: {
    "--step-icon-background": {
      default: tokens["--osechi-color-default"],
      [`${pressableInactive}:hover`]: {
        default: null,
        [canHover]: tokens["--osechi-color-gray-7"],
      },
      [`${pressableInactive}:active`]: tokens["--osechi-color-gray-7"],
      [progress]: "transparent",
      [completed]: stepperLook.color,
      [`${completed}${pressable}:active`]: stepperLook.colorPressed,
    },
    "--step-icon-text": {
      default: tokens["--osechi-color-text"],
      [completed]: stepperLook.completedText,
      [`${progress}${pressable}:active`]: tokens["--osechi-color-gray-8"],
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: { default: "center", [vertical]: "stretch" },
    cursor: { default: null, ":not([data-allow-click])": "default" },
    display: "flex",
    flexDirection: {
      default: "row",
      [iconOnTheRight]: "row-reverse",
      [labelBelow]: "column",
    },
    fontFamily: tokens["--osechi-font-family"],
    marginTop: { default: null, [vertical]: { default: halfALine, "[data-first]": 0 } },
    maxWidth: { default: "100%", [labelBelow]: "calc(var(--stepper-icon-size) * 4)" },
    minHeight: {
      default: null,
      [vertical]: {
        default: `calc(${stepperLook.iconSize} + ${tokens["--osechi-spacing-xl"]} + ${halfALine})`,
        "[data-last]": "auto",
      },
    },
    minWidth: { default: null, [labelBelow]: stepperLook.iconSize },
    position: "relative",
    touchAction: "manipulation",
    transform: { default: null, [`${pressable}:active`]: "scale(0.97)" },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: { default: "transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    "::after": {
      content: '""',
      insetBlock: {
        default: 0,
        [onATouchScreen]: {
          default: "min(0px, calc((100% - 2.75rem) / 2))",
          [vertical]: 0,
        },
      },
      insetInline: 0,
      position: "absolute",
    },
  },
  stepWrapper: {
    flexShrink: 0,
    position: "relative",
  },
  verticalSeparator: {
    backgroundColor: {
      default: stepperLook.lineColor,
      "[data-active]": "var(--stepper-color)",
      [forcedColors]: { default: "GrayText", "[data-active]": "Highlight" },
    },
    borderRadius: 9999,
    insetBlockEnd: 0,
    insetBlockStart: `calc(${stepperLook.iconSize} + ${halfALine})`,
    insetInlineStart: `calc((${stepperLook.iconSize} - ${stepperLook.line}) / 2)`,
    position: "absolute",
    transitionDuration: "150ms",
    transitionProperty: { default: "background-color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: stepperLook.line,
  },
  stepIcon: {
    alignItems: "center",
    backgroundColor: "var(--step-icon-background)",
    borderColor: {
      default: "transparent",
      [progress]: stepperLook.color,
      [forcedColors]: {
        default: "GrayText",
        [progress]: "Highlight",
        [completed]: "Highlight",
      },
    },
    borderRadius: "var(--stepper-radius, 9999px)",
    borderStyle: "solid",
    borderWidth: stepperLook.line,
    boxSizing: "border-box",
    color: "var(--step-icon-text)",
    display: "flex",
    fontSize: stepperLook.fontSize,
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: stepperLook.iconSize,
    justifyContent: "center",
    lineHeight: 1,
    minHeight: stepperLook.iconSize,
    minWidth: stepperLook.iconSize,
    overflow: "hidden",
    position: "relative",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color, border-color, color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: stepperLook.iconSize,
  },
  stepCompletedIcon: layer,
  stepIconContent: layer,
  stepLoader: {},
  stepBody: {
    alignItems: { default: "flex-start", [iconOnTheRight]: "flex-end", [labelBelow]: "center" },
    display: "flex",
    flexDirection: "column",
    justifyContent: { default: "center", [vertical]: "flex-start" },
    marginInlineEnd: {
      default: 0,
      [iconOnTheRight]: tokens["--osechi-spacing-sm"],
      [labelBelow]: 0,
    },
    marginInlineStart: {
      default: tokens["--osechi-spacing-sm"],
      [iconOnTheRight]: 0,
      [labelBelow]: 0,
    },
    marginTop: { default: 0, [labelBelow]: halfALine },
    maxWidth: "100%",
    minWidth: 0,
    overflowWrap: "anywhere",
    textAlign: { default: "start", [iconOnTheRight]: "end", [labelBelow]: "center" },
  },
  stepLabel: {
    fontSize: stepperLook.fontSize,
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.15,
  },
  stepDescription: {
    fontSize: `calc(${stepperLook.fontSize} - 0.125rem)`,
    lineHeight: 1.2,
    marginTop: "0.125rem",
  },
});

export type StepperStepProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The content, shown under the steps while this step is active. It is created when the step becomes active and removed after, unless the `Stepper` has `keepMounted`. */
    children?: JSX.Element;
    /** The index the step stands for, its place among the steps unless given. Its content still follows its place. */
    step?: number;
    /** Follows the active step unless given. */
    state?: StepperStepState;
    /** This step's colour in place of the one of the `Stepper`. */
    color?: OsechiColor;
    /** `false` leaves out the icon and the line under it. */
    withIcon?: boolean;
    /** Drawn in place of the number of the step: an element, or a component that is given `step`. */
    icon?: StepperFragment;
    /** Drawn in place of the tick once the step is completed. */
    completedIcon?: StepperFragment;
    /** Drawn in place of `icon` while the step is active. */
    progressIcon?: StepperFragment;
    label?: StepperFragment;
    description?: StepperFragment;
    /** The width and the height of this icon in place of the one of the `Stepper`. */
    iconSize?: VariableProp<typeof stepperStepVariables, "step-icon-size">;
    /** The side of the label this icon is on in place of the one of the `Stepper`. */
    iconPosition?: StepperIconPosition;
    /** `vertical` draws the line under the icon, `horizontal` leaves it out; as the `Stepper` unless given. */
    orientation?: StepperOrientation;
    /** Draws a `Loader` in place of the icon. */
    loading?: boolean;
    /** `false` makes the step take no press. */
    allowStepClick?: boolean;
    /** Whether the user may select the step, in place of what `allowNextStepsSelect` of the `Stepper` gives. */
    allowStepSelect?: boolean;
  }
>;

const defaults = defaultsOf<StepperStepProps>(stepperStepVariables)({ withIcon: true });

function drawnAt(step: Accessor<number>, fragment: StepperFragment): JSX.Element {
  const isComponent = typeof fragment === "function" && fragment.length > 0;
  if (!isComponent) return fragment as JSX.Element;
  const Fragment = fragment as (props: { readonly step: number }) => JSX.Element;
  return <Fragment step={step()} />;
}

export function StepperStep(rawProps: StepperStepProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const stepper = useStepper("Stepper.Step");
  const place = createPlaceOfAStep();
  const step = () => props.step ?? place.index();
  const state = createMemo(() => props.state ?? stateOfStep(step(), stepper.active()), {
    lazy: true,
  });
  const isCompleted = () => state() === "stepCompleted";
  const takesPress = createMemo(
    () =>
      isStepSelectable({
        state: state(),
        stepperTakesPresses: stepper.takesPresses(),
        allowNextStepsSelect: stepper.allowNextStepsSelect(),
        allowStepSelect: props.allowStepSelect,
        allowStepClick: props.allowStepClick,
      }),
    { lazy: true },
  );
  const iconPosition = () => props.iconPosition ?? stepper.iconPosition();
  const drawsTheLine = () =>
    (props.orientation ?? stepper.orientation()) === "vertical" && !place.isLast();
  const mark = (on: boolean) => (on ? "" : undefined);
  const progressMark = () => mark(state() === "stepProgress");
  const completedMark = () => mark(isCompleted());
  const carried = stepper.carried(
    Object.fromEntries(
      stepperStepParts.map((name) => [name === "step" ? "root" : name, name] as const),
    ),
  );
  const { root, part } = createParts(stepperStepVariables, styles, props, {
    color: {
      filled: { color: "--step-color", text: "--step-contrast-color" },
      autoContrast: stepper.autoContrast,
    },
    variables: { "step-icon-size": "iconSize" },
    keep: [
      "allowStepClick",
      "allowStepSelect",
      "children",
      "color",
      "completedIcon",
      "description",
      "icon",
      "iconPosition",
      "label",
      "loading",
      "onClick",
      "orientation",
      "progressIcon",
      "state",
      "step",
      "withIcon",
    ],
    mod: () => ({
      "allow-click": takesPress(),
      completed: isCompleted(),
      first: place.index() === 0,
      "icon-position": iconPosition(),
      "label-position": stepper.labelPosition(),
      last: place.isLast(),
      orientation: stepper.orientation(),
      progress: state() === "stepProgress",
    }),
    own: {
      get "aria-current"() {
        const written = givenUnder(props.attributes?.root, "aria-current");
        return state() === "stepProgress" && written === undefined ? ("step" as const) : undefined;
      },
    },
    carried,
    isPressable: takesPress,
    wraps: [],
  });
  const verticalSeparator = part("verticalSeparator");
  const drawn = (fragment: StepperFragment) => drawnAt(step, fragment);
  const color = (): OsechiColor | undefined => {
    if (props.color) return props.color;
    return stepper.color();
  };
  const loader = (color: OsechiColor | undefined) => (
    <Loader
      unstyled={isUnstyled(props, carried)}
      {...part("stepLoader")}
      size={`calc(${stepperLook.iconSize} / 2)`}
      color={color}
    />
  );
  const drawnFirst = (fragments: readonly (() => StepperFragment)[]): JSX.Element => {
    for (const read of fragments) {
      const fragment = read();
      if (typeof fragment === "function" || rendersSomething(fragment)) return drawn(fragment);
    }
    return undefined;
  };
  const draw = () => {
    const iconState = createMemo<StepperStepState>((shown) =>
      isCompleted() ? (shown ?? state()) : state(),
    );
    const inProgress = [() => props.progressIcon, stepper.progressIcon];
    const icon = children(() => {
      if (props.loading) return loader(color());
      return drawnFirst([
        ...(iconState() === "stepProgress" ? inProgress : []),
        () => props.icon,
        stepper.icon,
        () => String(step() + 1),
      ]);
    });
    const completedIcon = children(() => {
      if (props.loading) return loader("currentColor");
      return drawnFirst([
        () => props.completedIcon,
        stepper.completedIcon,
        () => <CheckIcon size="60%" />,
      ]);
    });
    const label = children(() => drawn(props.label));
    const description = children(() => drawn(props.description));
    const hasLabel = () => rendersSomething(label());
    const hasDescription = () => rendersSomething(description());
    const drawing = children(() => (
      <>
        <Show when={props.withIcon}>
          <span {...part("stepWrapper")}>
            <span
              {...part("stepIcon")}
              data-progress={progressMark()}
              data-completed={completedMark()}
            >
              <TransitionWithoutThemeDefaults
                mounted={isCompleted()}
                transition="slide-down"
                duration={iconDuration}
              >
                {(motion) => (
                  <span
                    {...part("stepCompletedIcon", () => ({ style: motion() }))}
                    aria-hidden={isCompleted() ? undefined : "true"}
                  >
                    {completedIcon()}
                  </span>
                )}
              </TransitionWithoutThemeDefaults>
              <TransitionWithoutThemeDefaults
                mounted={!isCompleted()}
                transition="slide-up"
                duration={iconDuration}
              >
                {(motion) => (
                  <span
                    {...part("stepIconContent", () => ({ style: motion() }))}
                    aria-hidden={isCompleted() ? "true" : undefined}
                  >
                    {icon()}
                  </span>
                )}
              </TransitionWithoutThemeDefaults>
            </span>
            <Show when={drawsTheLine()}>
              <span {...verticalSeparator} data-active={completedMark()} />
            </Show>
          </span>
        </Show>
        <Show when={hasLabel() || hasDescription()}>
          <span
            {...part("stepBody")}
            data-icon-position={iconPosition()}
            data-label-position={stepper.labelPosition()}
            data-orientation={stepper.orientation()}
          >
            <Show when={hasLabel()}>
              <span {...part("stepLabel")}>{label()}</span>
            </Show>
            <Show when={hasDescription()}>
              <span {...part("stepDescription")}>{description()}</span>
            </Show>
          </span>
        </Show>
      </>
    ));
    return (
      <UnstyledButton
        {...root}
        tabindex={takesPress() ? 0 : -1}
        onClick={(event: MouseEvent) => {
          callHandler(props.onClick, event);
          if (takesPress()) stepper.select(step());
        }}
        unstyled={isUnstyled(props, carried)}
      >
        {drawing()}
      </UnstyledButton>
    );
  };
  return place.take({ draw, content: () => props.children });
}

StepperStep.classes = {
  root: stableClass("StepperStep", "root"),
  stepLoader: stableClass("StepperStep", "stepLoader"),
  verticalSeparator: stableClass("StepperStep", "verticalSeparator"),
  stepWrapper: stableClass("StepperStep", "stepWrapper"),
  stepIcon: stableClass("StepperStep", "stepIcon"),
  stepCompletedIcon: stableClass("StepperStep", "stepCompletedIcon"),
  stepIconContent: stableClass("StepperStep", "stepIconContent"),
  stepBody: stableClass("StepperStep", "stepBody"),
  stepLabel: stableClass("StepperStep", "stepLabel"),
  stepDescription: stableClass("StepperStep", "stepDescription"),
};
StepperStep.extend = extend<StepperStepProps>;
StepperStep.withProps = withProps(StepperStep);
