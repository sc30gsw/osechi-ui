import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Accessor, children, createMemo, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { CheckIcon } from "#/src/check-icon.tsx";
import type { OsechiColor } from "#/src/colors.ts";
import { Loader } from "#/src/Loader.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import { createParts, givenUnder } from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { type StepperFragment, stepperStepParts, useStepper } from "#/src/stepper-context.ts";
import { stepperLook } from "#/src/stepper-look.stylex.ts";
import type { PlaceOfAStep } from "#/src/stepper-places.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { isStepSelectable, stateOfStep } from "#/src/stepper-states.ts";
import type { StepperStepProps } from "#/src/StepperStep.tsx";
import { stepperStepVariables } from "#/src/StepperStep.variables.ts";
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

const layer = {
  alignItems: "center",
  display: "flex",
  inset: 0,
  justifyContent: "center",
  position: "absolute",
} as const;

export const styles = stylex.create({
  root: {
    "--step-icon-background": {
      default: tokens["--osechi-color-default"],
      [`${pressableInactive}:hover`]: {
        default: null,
        [canHover]: tokens["--osechi-color-default-hover"],
      },
      [`${pressableInactive}:active`]: tokens["--osechi-color-default-hover"],
      [progress]: "transparent",
      [completed]: stepperLook.color,
      [`${completed}${pressable}:active`]: stepperLook.colorPressed,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    "--step-icon-press": { default: null, [`${progress}${pressable}:active`]: "scale(0.94)" },
    "--step-icon-text": {
      default: tokens["--osechi-color-text"],
      [completed]: stepperLook.completedText,
    },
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
    gap: { default: tokens["--osechi-spacing-sm"], [labelBelow]: stepperLook.halfALine },
    maxWidth: { default: "100%", [labelBelow]: "calc(var(--stepper-icon-size) * 4)" },
    minHeight: {
      default: null,
      [`${vertical}:not([data-last])`]: `calc(${stepperLook.iconSize} + ${tokens["--osechi-spacing-xl"]} + ${stepperLook.halfALine})`,
    },
    position: "relative",
    textAlign: { default: null, [iconOnTheRight]: "end", [labelBelow]: "center" },
    transform: { default: null, [`${pressable}:active`]: shrinks.to97 },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: { default: "transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    "::after": {
      content: '""',
      inset: {
        default: null,
        [onATouchScreen]: {
          default: null,
          '[data-orientation="horizontal"]': "min(0px, calc((100% - 2.75rem) / 2)) 0",
        },
      },
      position: "absolute",
    },
  },
  stepWrapper: {
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    position: "relative",
  },
  verticalSeparator: {
    backgroundColor: {
      default: stepperLook.lineColor,
      "[data-active]": "var(--stepper-color)",
      [forcedColors]: { default: "GrayText", "[data-active]": "Highlight" },
    },
    borderRadius: "9999px",
    insetBlockEnd: 0,
    insetBlockStart: `calc(${stepperLook.iconSize} + ${stepperLook.halfALine})`,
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
    overflow: "hidden",
    position: "relative",
    transform: "var(--step-icon-press, none)",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color, border-color, color, transform",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: stepperLook.iconSize,
  },
  stepCompletedIcon: layer,
  stepIconContent: layer,
  stepLoader: {},
  stepBody: { maxWidth: "100%", minWidth: 0 },
  stepLabel: {
    display: "block",
    fontSize: stepperLook.fontSize,
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.15,
  },
  stepDescription: {
    display: "block",
    fontSize: `calc(${stepperLook.fontSize} - 0.125rem)`,
    lineHeight: 1.2,
    marginTop: "0.125rem",
  },
});

function drawnAt(step: Accessor<number>, fragment: StepperFragment): JSX.Element {
  const isComponent = typeof fragment === "function" && fragment.length > 0;
  if (!isComponent) return fragment as JSX.Element;
  const Fragment = fragment as (props: { readonly step: number }) => JSX.Element;
  return <Fragment step={step()} />;
}

function IconLayer(props: {
  readonly shown: boolean;
  readonly slide: "slide-down" | "slide-up";
  readonly children: (layer: () => ComponentProps<"span">) => JSX.Element;
}): JSX.Element {
  return (
    <TransitionWithoutThemeDefaults
      mounted={props.shown}
      transition={props.slide}
      duration={iconDuration}
    >
      {(motion) =>
        props.children(() => ({
          "aria-hidden": props.shown ? undefined : "true",
          style: motion(),
        }))
      }
    </TransitionWithoutThemeDefaults>
  );
}

type DrawnStepProps = StepperStepProps & { readonly at: PlaceOfAStep };

export const stepperStepOptions = {
  color: { filled: { color: "--step-color", text: "--step-contrast-color" } },
  variables: { "step-icon-size": "iconSize" },
} as const;

export function DrawnStep(props: DrawnStepProps): JSX.Element {
  const stepper = useStepper("Stepper.Step");
  const step = () => props.step ?? props.at.index();
  const state = createMemo(() => props.state ?? stateOfStep(step(), stepper.active()));
  const isCompleted = () => state() === "stepCompleted";
  const takesPress = createMemo(
    () =>
      props.disabled !== true &&
      isStepSelectable({
        state: state(),
        stepperTakesPresses: stepper.takesPresses(),
        allowNextStepsSelect: stepper.allowNextStepsSelect(),
        allowStepSelect: props.allowStepSelect,
        allowStepClick: props.allowStepClick,
      }),
  );
  const iconPosition = () => props.iconPosition ?? stepper.iconPosition();
  const drawsTheLine = () =>
    (props.orientation ?? stepper.orientation()) === "vertical" && !props.at.isLast();
  const mark = (on: boolean) => (on ? "" : undefined);
  const progressMark = () => mark(state() === "stepProgress");
  const completedMark = () => mark(isCompleted());
  const carried = stepper.carried(
    Object.fromEntries(
      stepperStepParts.map((name) => [name === "step" ? "root" : name, name] as const),
    ),
  );
  const { root, part } = createParts(stepperStepVariables, styles, props, {
    ...stepperStepOptions,
    color: { ...stepperStepOptions.color, autoContrast: stepper.autoContrast },
    drawnByComponents: ["stepLoader"],
    keep: [
      "allowStepClick",
      "allowStepSelect",
      "at",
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
      "icon-position": iconPosition(),
      "label-position": stepper.labelPosition(),
      last: props.at.isLast(),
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
  const showsProgress = createMemo<boolean>((shown) =>
    isCompleted() ? shown === true : state() === "stepProgress",
  );
  const inProgress = [() => props.progressIcon, stepper.progressIcon];
  const icon = () => {
    if (props.loading) return loader(color());
    return drawnFirst([
      ...(showsProgress() ? inProgress : []),
      () => props.icon,
      stepper.icon,
      () => String(step() + 1),
    ]);
  };
  const completedIcon = () => {
    if (props.loading) return loader("currentColor");
    return drawnFirst([
      () => props.completedIcon,
      stepper.completedIcon,
      () => <CheckIcon size="60%" />,
    ]);
  };
  const label = children(() => drawn(props.label));
  const description = children(() => drawn(props.description));
  const hasLabel = () => rendersSomething(label());
  const hasDescription = () => rendersSomething(description());
  const drawing = children(() => (
    <>
      <Show when={props.withIcon} fallback={<span />}>
        <span {...part("stepWrapper")}>
          <span
            {...part("stepIcon")}
            data-progress={progressMark()}
            data-completed={completedMark()}
          >
            <IconLayer shown={isCompleted()} slide="slide-down">
              {(layer) => (
                <span {...part("stepCompletedIcon", () => layer())}>{completedIcon()}</span>
              )}
            </IconLayer>
            <IconLayer shown={!isCompleted()} slide="slide-up">
              {(layer) => <span {...part("stepIconContent", () => layer())}>{icon()}</span>}
            </IconLayer>
          </span>
          <Show when={drawsTheLine()}>
            <span {...verticalSeparator} data-active={completedMark()} />
          </Show>
        </span>
      </Show>
      <Show when={hasLabel() || hasDescription()}>
        <span {...part("stepBody")}>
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
}
