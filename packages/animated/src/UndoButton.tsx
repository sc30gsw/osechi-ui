import type { JSX, ValidComponent } from "@solidjs/web";
import { Button, type ButtonProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  rendersSomething,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, createEffect, Show } from "solid-js";
import { createUndo } from "#/src/internal-undo.ts";
import type { UndoPhase } from "#/src/internal-undo-decisions.ts";
import { undoButtonVariables } from "#/src/UndoButton.variables.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const empties = stylex.keyframes({
  from: { strokeDashoffset: 0 },
  to: { strokeDashoffset: -1 },
});

const styles = stylex.create({
  root: {},
  labels: {
    alignItems: "center",
    display: "inline-grid",
    height: "100%",
    justifyItems: "center",
  },
  text: {
    alignItems: "center",
    display: "inline-flex",
    gap: tokens["--osechi-spacing-xs"],
    gridArea: "1 / 1",
    opacity: { default: 1, "[aria-hidden]": 0 },
    transform: {
      default: "none",
      "[aria-hidden]": "translateY(60%)",
      '[aria-hidden][data-label="idle"]': "translateY(-60%)",
    },
    transitionDuration: {
      default: tokens["--osechi-duration-normal"],
      [reducedMotion]: "0ms",
    },
    transitionProperty: {
      default: "opacity, transform",
      "[aria-hidden]": "opacity, transform, visibility",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: "visible", "[aria-hidden]": "hidden" },
  },
  timer: {
    alignItems: "center",
    display: "inline-grid",
    flexShrink: 0,
    fontVariantNumeric: "tabular-nums",
    height: "1.625em",
    justifyItems: "center",
    width: "1.625em",
  },
  ring: {
    display: { default: "block", [reducedMotion]: "none" },
    fill: "none",
    gridArea: "1 / 1",
    height: "100%",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeWidth: 2.5,
    transform: "rotate(-90deg)",
    width: "100%",
  },
  track: { opacity: 0.25 },
  arc: {
    animationDuration: "var(--undo-duration)",
    animationFillMode: "forwards",
    animationName: { default: "none", "[data-counting]": empties },
    animationPlayState: { default: "paused", "[data-running]": "running" },
    animationTimingFunction: "linear",
  },
  seconds: {
    fontSize: "0.75em",
    gridArea: "1 / 1",
    lineHeight: 1,
  },
});

export type UndoButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Called at the press that acts. Exactly one of `onUndo` and `onSettle` follows each call, unless the tab closes first. */
    onAct: () => void;
    /** Called at a press within the time, which takes the action back. */
    onUndo: () => void;
    /** Called once the time is up, or when the component leaves the page before that, so an app that puts off the real work until then does it here. Closing the tab does not call it. */
    onSettle?: () => void;
    /** What the button says while a press takes the action back. */
    undoLabel: Exclude<JSX.Element, null | undefined | boolean>;
    /** The milliseconds in which a press takes the action back, 6000 unless given. They stop while the page is hidden, and while the pointer or the keyboard focus comes to the button after the press. A change counts from the next press that acts. With `Infinity` the button waits for the press with no end, and with 0 it settles at once. A time limit needs a way around it (WCAG 2.2.1), so give `Infinity`, or keep another way to take the action back. */
    undoDuration?: number;
    /** What the button says for two seconds after the time is up, and for good with `once`. The `children` unless given. */
    settledLabel?: JSX.Element;
    /** Keeps the button as it is once the time is up: it stays disabled, and keeps the focus. */
    once?: boolean;
    /** Not taken: give `onAct` and `onUndo`. */
    onClick?: never;
    autoContrast?: ButtonProps["autoContrast"];
    children?: ButtonProps["children"];
    color?: ButtonProps["color"];
    disabled?: ButtonProps["disabled"];
    fullWidth?: ButtonProps["fullWidth"];
    gradient?: ButtonProps["gradient"];
    justify?: ButtonProps["justify"];
    leftSection?: ButtonProps["leftSection"];
    loaderProps?: ButtonProps["loaderProps"];
    loading?: ButtonProps["loading"];
    radius?: ButtonProps["radius"];
    rightSection?: ButtonProps["rightSection"];
    size?: ButtonProps["size"];
    variant?: ButtonProps["variant"];
  },
  keyof typeof Button.classes
>;

const defaults = defaultsOf<UndoButtonProps>(undoButtonVariables)({
  component: "button",
  undoDuration: 6000,
});

const circle = { cx: 12, cy: 12, r: 10.5, pathLength: 1 };

export function UndoButton<T extends ValidComponent = "button">(
  props: UndoButtonProps<T>,
): JSX.Element;
export function UndoButton(props: UndoButtonProps): JSX.Element;
export function UndoButton(rawProps: UndoButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const undo = createUndo({
    duration: () => props.undoDuration,
    once: () => Boolean(props.once),
    disabled: () => Boolean(props.disabled),
    call: (name) => props[name]?.(),
  });
  const { root, part } = createParts(undoButtonVariables, styles, props, {
    keep: [
      "children",
      "onAct",
      "onUndo",
      "onSettle",
      "undoLabel",
      "undoDuration",
      "settledLabel",
      "once",
      "onClick",
    ],
    variables: {
      "undo-duration": () => {
        const isCounting = undo.phase() === "undoable" && undo.hasAnEnd();
        return isCounting ? `${undo.duration()}ms` : undefined;
      },
    },
    mod: () => ({ phase: undo.phase(), disabled: undo.isSpent() }),
    wraps: Object.keys(Button.classes),
  });
  const flag = (on: boolean) => (on ? "" : undefined);
  const settledLabel = children(() => props.settledLabel);
  const labelShown = (): UndoPhase =>
    undo.phase() === "settled" && !rendersSomething(settledLabel()) ? "idle" : undo.phase();
  const Label = (given: { of: UndoPhase; children: JSX.Element }) => {
    const isOff = () => labelShown() !== given.of;
    return (
      <span
        {...part("text")}
        data-label={given.of}
        aria-hidden={isOff() ? "true" : undefined}
        hidden={isOff() && props.unstyled}
      >
        {given.children}
      </span>
    );
  };
  const track = part("track");
  const arc = part("arc");
  const held: { arc?: SVGElement } = {};
  createEffect(undo.isRunning, () => {
    for (const ring of held.arc?.getAnimations() ?? []) ring.currentTime = undo.timeGone();
  });
  return (
    <Button
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size}
      variant={props.variant}
      aria-disabled={undo.isSpent() ? "true" : props["aria-disabled"]}
      onClick={(event: MouseEvent) => {
        if (undo.press() !== "onAct") event.preventDefault();
      }}
      onKeyDown={(event: KeyboardEvent) => {
        callHandler(props.onKeyDown, event);
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
      onPointerEnter={(event: PointerEvent) => {
        callHandler(props.onPointerEnter, event);
        undo.hold("pointer", true);
      }}
      onPointerLeave={(event: PointerEvent) => {
        callHandler(props.onPointerLeave, event);
        undo.hold("pointer", false);
      }}
      onFocus={(event: FocusEvent & { currentTarget: HTMLElement }) => {
        callHandler(props.onFocus, event);
        undo.hold("focus", event.currentTarget.matches(":focus-visible"));
      }}
      onBlur={(event: FocusEvent) => {
        callHandler(props.onBlur, event);
        undo.hold("focus", false);
      }}
    >
      <span {...part("labels")} aria-live="polite">
        <Label of="idle">{props.children}</Label>
        <Label of="undoable">
          {props.undoLabel}
          <Show when={undo.hasAnEnd()}>
            <span {...part("timer")} aria-hidden="true">
              <svg {...part("ring")} viewBox="0 0 24 24">
                <circle {...circle} {...track} />
                <circle
                  {...circle}
                  {...arc}
                  ref={(element: SVGElement) => {
                    held.arc = element;
                  }}
                  stroke-dasharray="1"
                  data-counting={flag(undo.phase() === "undoable")}
                  data-running={flag(undo.isRunning())}
                />
              </svg>
              <span {...part("seconds")}>{undo.secondsLeft()}</span>
            </span>
          </Show>
        </Label>
        <Show when={rendersSomething(settledLabel())}>
          <Label of="settled">{settledLabel()}</Label>
        </Show>
      </span>
    </Button>
  );
}

UndoButton.classes = {
  ...stableClassesLike("UndoButton", Button.classes),
  labels: stableClass("UndoButton", "labels"),
  text: stableClass("UndoButton", "text"),
  timer: stableClass("UndoButton", "timer"),
  ring: stableClass("UndoButton", "ring"),
  track: stableClass("UndoButton", "track"),
  arc: stableClass("UndoButton", "arc"),
  seconds: stableClass("UndoButton", "seconds"),
};
UndoButton.extend = extend<UndoButtonProps>;
const generic: <T extends ValidComponent = "button">(props: UndoButtonProps<T>) => JSX.Element =
  UndoButton;
UndoButton.withProps = withProps(generic);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    UndoButton: UndoButtonProps;
  }
}
